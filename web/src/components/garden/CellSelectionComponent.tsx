import StepIndicator from "@/components/StepIndicator";
import { productName } from "@/lib/productName";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { apiClient, productsApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { AlertCircle, Building2, CheckCircle2, Grid3X3, Loader2, Sprout, TreePine } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

interface CellSelectionComponentProps {
    orderId?: string;
    productId?: number;
    preSelectedGardenId?: number;
    preSelectedBedId?: number;
    isStandalone?: boolean;
    onComplete?: () => void;
}

const CellSelectionComponent: React.FC<CellSelectionComponentProps> = ({
    orderId,
    productId,
    preSelectedGardenId,
    preSelectedBedId,
    isStandalone = false,
    onComplete,
}) => {
    const { t } = useTranslation();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [productSelections, setProductSelections] = useState({});
    const [currentProductIndex, setCurrentProductIndex] = useState(0);
    const [orderDetails, setOrderDetails] = useState(null);
    const [selectedGarden, setSelectedGarden] = useState(null);
    const [selectedBed, setSelectedBed] = useState(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    const productSlugsFromUrl = searchParams.get("product_slugs");
    const gardenIdFromUrl = searchParams.get("garden_id");
    const bedIdFromUrl = searchParams.get("bed_id");

    const productSlugs = productSlugsFromUrl ? productSlugsFromUrl.split(",") : [];

    const { data: productsData, isLoading: productsLoading } = useQuery({
        queryKey: ["products-by-slugs", productSlugs],
        queryFn: async () => {
            if (productSlugs.length === 0) return [];
            const products = await Promise.all(productSlugs.map((slug) => productsApi.getProduct(slug)));

            const productMap = new Map();
            products.forEach((res) => {
                const product = res.data;
                const key = `${product.name}-${product.age}`;

                if (productMap.has(key)) {
                    const existing = productMap.get(key);
                    existing.quantity += 1;
                    existing.productIds.push(product.id);
                } else {
                    productMap.set(key, {
                        Product: product,
                        quantity: 1,
                        productIds: [product.id],
                    });
                }
            });

            return Array.from(productMap.values());
        },
        enabled: productSlugs.length > 0 && !isStandalone,
    });

    const { data: singleProductData, isLoading: singleProductLoading } = useQuery({
        queryKey: ["product", productId],
        queryFn: () => productsApi.getProduct(productId?.toString()),
        enabled: !!productId && isStandalone,
    });

    const gardenProducts = isStandalone ? (singleProductData ? [{ Product: singleProductData.data, quantity: 1 }] : []) : productsData || [];

    const currentProduct = gardenProducts[currentProductIndex];

    const { data: gardensData, isLoading: gardensLoading } = useQuery({
        queryKey: ["gardens-for-age", currentProduct?.Product?.age],
        queryFn: () =>
            productsApi.getGardensForProductAge({
                age: currentProduct.Product.age,
                status: currentProduct.Product.status,
                birth_date: currentProduct.Product.birth_date,
            }),
        enabled: !!currentProduct?.Product?.age,
    });

    const { data: bedsData, isLoading: bedsLoading } = useQuery({
        queryKey: ["beds-for-age", selectedGarden, currentProduct?.Product?.age],
        queryFn: () =>
            productsApi.getBedsForProductAge({
                age: currentProduct.Product.age,
                garden_id: selectedGarden!,
                status: currentProduct.Product.status,
                birth_date: currentProduct.Product.birth_date,
            }),
        enabled: !!selectedGarden && !!currentProduct?.Product?.age,
    });

    const { data: availableCellsData, isLoading: cellsLoading } = useQuery({
        queryKey: ["available-cells", selectedGarden, selectedBed],
        queryFn: () =>
            productsApi.getAvailableCells({
                garden_id: selectedGarden!,
                bed_id: selectedBed!,
            }),
        enabled: !!selectedGarden && !!selectedBed,
    });

    useEffect(() => {
        if (productsData && productsData.length > 0) {
            const initialSelections = {};
            productsData.forEach((item: any) => {
                if (item.Product) {
                    initialSelections[item.Product.id] = {
                        product_id: item.Product.id,
                        product_ids: item.productIds || [item.Product.id],
                        quantity: item.quantity,
                        selected_cells: [],
                        completed: false,
                    };
                }
            });
            setProductSelections(initialSelections);
        } else if (singleProductData?.data && isStandalone) {
            const initialSelections = {};
            initialSelections[singleProductData.data.id] = {
                product_id: singleProductData.data.id,
                product_ids: [singleProductData.data.id],
                quantity: 1,
                selected_cells: [],
                completed: false,
            };
            setProductSelections(initialSelections);
        }
    }, [productsData, singleProductData, isStandalone]);

    useEffect(() => {
        if (preSelectedGardenId && preSelectedBedId) {
            setSelectedGarden(preSelectedGardenId);
            setSelectedBed(preSelectedBedId);
        } else if (gardenIdFromUrl && bedIdFromUrl) {
            setSelectedGarden(parseInt(gardenIdFromUrl));
            setSelectedBed(parseInt(bedIdFromUrl));
        }
    }, [gardenIdFromUrl, bedIdFromUrl, preSelectedGardenId, preSelectedBedId]);

    const isValidForCellSelection = isStandalone || gardenProducts.length > 0;

    const currentSelection = currentProduct ? productSelections[currentProduct.Product.id] : null;

    const handleCellToggle = (cellId: number, gardenId: number, bedId: number) => {
        if (!currentProduct) return;
        const productId = currentProduct.Product.id;
        const currentCells = productSelections[productId]?.selected_cells || [];
        const exists = currentCells.findIndex((c) => c.cell_id === cellId);

        if (exists >= 0) {
            const newCells = currentCells.filter((_, i) => i !== exists);
            setProductSelections((prev) => ({
                ...prev,
                [productId]: {
                    ...prev[productId],
                    selected_cells: newCells,
                    completed: newCells.length === currentProduct.quantity,
                },
            }));
        } else {
            if (currentCells.length < currentProduct.quantity) {
                const newCells = [...currentCells, { cell_id: cellId, garden_id: gardenId, bed_id: bedId }];
                setProductSelections((prev) => ({
                    ...prev,
                    [productId]: {
                        ...prev[productId],
                        selected_cells: newCells,
                        completed: prev[productId].completed,
                    },
                }));
            }
        }
    };

    const handleGardenSelect = (id: number) => {
        setSelectedGarden(id);
        setSelectedBed(null);
    };
    const handleBedSelect = (id: number) => {
        setSelectedBed(id);
    };
    const handleNextProduct = () => {
        if (currentProductIndex < gardenProducts.length - 1) {
            setCurrentProductIndex((i) => i + 1);
        }
    };
    const handlePreviousProduct = () => {
        if (currentProductIndex > 0) {
            setCurrentProductIndex((i) => i - 1);
        }
    };

    const assignCellsMutation = useMutationHooks(
        async (assignment: { product_ids: number[]; cell_ids: number[] }) => {
            return productsApi.assignCells(assignment);
        },
        {
            onSuccess: (data) => {
                const hasSuccess = data.data?.some((item: any) => item.success);

                if (hasSuccess) {
                    const productId = currentProduct.Product.id;
                    setProductSelections((prev) => ({
                        ...prev,
                        [productId]: {
                            ...prev[productId],
                            completed: true,
                        },
                    }));

                    if (isStandalone) {
                        onComplete?.();
                    } else if (isLastProduct) {
                        navigate(`/orders/success/${orderId}`);
                    }
                }
            },
            invalidateQueries: ["available-cells", selectedBed, "my-plants"],
            showToast: true,
        }
    );

    const handleAssignCells = () => {
        if (!currentProduct || !currentSelection) {
            toast({
                title: t("cellSelection.noCellSelectedTitle"),
                description: t("cellSelection.noCellSelectedDesc"),
                variant: "destructive",
            });
            return;
        }

        if (currentSelection.selected_cells.length === 0) {
            toast({
                title: t("cellSelection.noCellSelectedTitle"),
                description: t("cellSelection.noCellSelectedDesc"),
                variant: "destructive",
            });
            return;
        }

        if (currentSelection.selected_cells.length < currentProduct.quantity) {
            toast({
                title: t("cellSelection.notEnoughCellsTitle"),
                description: t("cellSelection.notEnoughCellsDesc", {
                    selected: currentSelection.selected_cells.length,
                    required: currentProduct.quantity,
                }),
                variant: "destructive",
            });
            return;
        }

        if (isStandalone) {
            setShowConfirmModal(true);
            return;
        }

        executeAssignment();
    };

    const executeAssignment = () => {
        if (!currentSelection) {
            toast({
                title: t("cellSelection.noCellSelectedTitle"),
                description: t("cellSelection.noCellSelectedDesc"),
                variant: "destructive",
            });
            return;
        }

        const productIds = currentSelection.product_ids || [currentProduct.Product.id];
        const cellIds = currentSelection.selected_cells.map((c) => c.cell_id);

        if (productIds.length === 0 || cellIds.length === 0) {
            toast({
                title: t("cellSelection.noCellSelectedTitle"),
                description: t("cellSelection.noCellSelectedDesc"),
                variant: "destructive",
            });
            return;
        }

        if (productIds.length !== cellIds.length) {
            toast({
                title: t("cellSelection.notEnoughCellsTitle"),
                description: t("cellSelection.notEnoughCellsDesc", {
                    selected: cellIds.length,
                    required: productIds.length,
                }),
                variant: "destructive",
            });
            return;
        }

        const assignment = {
            product_ids: productIds,
            cell_ids: cellIds,
        };

        assignCellsMutation.mutate(assignment);
        setShowConfirmModal(false);
    };

    const isLastProduct = currentProductIndex === gardenProducts.length - 1;
    const hasSelectedCells = (currentSelection?.selected_cells?.length || 0) > 0;
    const hasEnoughCells = (currentSelection?.selected_cells?.length || 0) === currentProduct?.quantity;
    const currentProductCompleted = currentSelection?.completed;

    const selectedGardenObj = gardensData?.data?.find((g: any) => g.id === selectedGarden);
    const selectedBedObj = bedsData?.data?.find((b: any) => b.id === selectedBed);

    if (productsLoading || gardensLoading || singleProductLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center py-3">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">{t("common.loading")}</p>
                </div>
            </div>
        );
    }

    if (!isValidForCellSelection) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Card>
                    <CardContent className="p-6 text-center">
                        <h3 className="font-semibold mb-2">{t("cellSelection.invalidOrderTitle")}</h3>
                        <Button onClick={() => navigate("/orders")}>{t("cellSelection.backToOrders")}</Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (gardenProducts.length === 0) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Card>
                    <CardContent className="p-6 text-center">
                        <TreePine className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-semibold mb-2">{t("cellSelection.noGardenProductsTitle")}</h3>
                        <Button onClick={() => navigate(isStandalone ? "/wallet" : `/orders/success/${orderId}`)}>{t("common.continue")}</Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className={`${isStandalone ? "bg-transparent" : "min-h-screen bg-gray-50"}`}>
            <div className={`${isStandalone ? "p-0" : "container mx-auto px-4 py-8"}`}>
                {!isStandalone && <StepIndicator currentStep={4} />}

                {currentProduct && (
                    <Card className="mb-6 mt-6">
                        <CardContent className="flex flex-col md:flex-row items-start md:items-center gap-4 p-4">
                            <div className="flex items-center gap-3 flex-1">
                                <div className="flex items-center gap-3">
                                    {currentProduct.Product?.images.length > 0 ? (
                                        <img
                                            src={currentProduct.Product?.images[0]}
                                            alt={currentProduct.Product?.name}
                                            className="aspect-square w-12 h-12 object-cover border rounded-lg"
                                        />
                                    ) : (
                                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                            <Sprout className="h-6 w-6 text-primary" />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-lg text-primary">{productName(currentProduct.Product)}</h3>
                                    <p className="text-sm text-muted-foreground">
                                        {t("cellSelection.quantity", { quantity: currentProduct.quantity })} ·{" "}
                                        {t("cellSelection.age", { age: currentProduct.Product.age })} · {formatPrice(currentProduct.Product.price)}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <Badge variant={currentProductCompleted ? "default" : "secondary"}>
                                    {currentSelection?.selected_cells?.length || 0}/{currentProduct.quantity} {t("cellSelection.cells")}
                                </Badge>
                                {currentProductCompleted && <div className="text-xs text-green-600 mt-1">✓ {t("cellSelection.completed")}</div>}
                                {!isStandalone && (
                                    <div className="text-sm text-muted-foreground">
                                        {t("cellSelection.product")} {currentProductIndex + 1}/{gardenProducts.length}
                                    </div>
                                )}
                            </div>
                            {!isStandalone && (
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={handlePreviousProduct} disabled={currentProductIndex === 0}>
                                        ←
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleNextProduct}
                                        disabled={currentProductIndex === gardenProducts.length - 1}
                                    >
                                        →
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                <div className="flex flex-col lg:flex-row gap-6">
                    <div className="w-full lg:w-80 lg:flex-shrink-0 space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Building2 className="h-4 w-4 text-green-600" />
                                    {t("cellSelection.selectGarden")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {gardensLoading ? (
                                    <div className="text-center py-3">
                                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-1" />
                                        <p className="text-xs text-muted-foreground">{t("common.loading")}</p>
                                    </div>
                                ) : gardensData?.data?.length > 0 ? (
                                    gardensData.data.map((garden: any) => (
                                        <div
                                            key={garden.id}
                                            className={`
                                                border rounded-lg p-3 cursor-pointer transition-all duration-200
                                                ${
                                                    selectedGarden === garden.id
                                                        ? "border-green-500 bg-green-50 shadow-md"
                                                        : "border-gray-200 hover:border-green-300 hover:bg-green-50/50"
                                                }
                                            `}
                                            onClick={() => handleGardenSelect(garden.id)}
                                        >
                                            <div className="flex items-center gap-2">
                                                {garden.image_url ? (
                                                    <img src={garden.image_url} alt={garden.name} className="w-8 h-8 object-cover rounded-md" />
                                                ) : (
                                                    <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                                                        <Building2 className="h-4 w-4 text-green-600" />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm truncate">{garden.name}</p>
                                                    <p className="text-xs text-muted-foreground truncate">
                                                        {garden.Beds?.length || 0} {t("cellSelection.beds")}
                                                    </p>
                                                </div>
                                                {selectedGarden === garden.id && <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-center text-muted-foreground py-4 text-sm">
                                        {t("cellSelection.noSuitableGardensFor")} {currentProduct?.Product?.age} {t("common.years")}
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        {selectedGarden && (
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Grid3X3 className="h-4 w-4 text-blue-600" />
                                        {t("cellSelection.selectBed")}
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">{selectedGardenObj?.name}</p>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    {bedsLoading ? (
                                        <div className="text-center py-3">
                                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-1" />
                                            <p className="text-xs text-muted-foreground">{t("common.loading")}</p>
                                        </div>
                                    ) : bedsData?.data?.length > 0 ? (
                                        bedsData.data.map((bed: any) => {
                                            return (
                                                <div
                                                    key={bed.id}
                                                    className={`
                                                        border rounded-lg p-3 cursor-pointer transition-all duration-200
                                                        ${
                                                            selectedBed === bed.id
                                                                ? "border-blue-500 bg-blue-50 shadow-md"
                                                                : "border-gray-200 hover:border-blue-300 hover:bg-blue-50/50"
                                                        }
                                                    `}
                                                    onClick={() => handleBedSelect(bed.id)}
                                                >
                                                    <div className="flex items-start gap-2">
                                                        <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 bg-blue-100">
                                                            <Grid3X3 className="h-4 w-4 text-blue-600" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <p className="font-medium text-sm">{bed.name}</p>
                                                            </div>
                                                            <div className="text-xs text-blue-600 font-medium">
                                                                {t("cellSelection.age", { age: bed.age })}
                                                            </div>
                                                        </div>
                                                        {selectedBed === bed.id && <CheckCircle2 className="h-4 w-4 text-blue-600 flex-shrink-0" />}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <p className="text-center text-muted-foreground py-4 text-sm">
                                            {t("cellSelection.noSuitableBedsFor")} {currentProduct?.Product?.age} {t("common.years")}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="flex-1 min-w-0 lg:min-w-0">
                        <Card className="h-fit">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    {!selectedGarden && (
                                        <>
                                            <Building2 className="h-5 w-5 text-green-600" />
                                            {t("cellSelection.selectGarden")}
                                        </>
                                    )}
                                    {selectedGarden && !selectedBed && (
                                        <>
                                            <Grid3X3 className="h-5 w-5 text-blue-600" />
                                            {t("cellSelection.selectBed")}
                                        </>
                                    )}
                                    {selectedGarden && selectedBed && (
                                        <>
                                            <Sprout className="h-5 w-5 text-purple-600" />
                                            {t("cellSelection.selectCellsForProduct")}
                                        </>
                                    )}
                                </CardTitle>
                                {selectedBed && (
                                    <p className="text-muted-foreground">
                                        {selectedGardenObj?.name} → {selectedBedObj?.name}
                                    </p>
                                )}
                            </CardHeader>
                            <CardContent>
                                {!selectedGarden && (
                                    <div className="text-center py-12">
                                        <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                        <h3 className="font-medium text-lg mb-2">{t("cellSelection.startBySelectingGarden")}</h3>
                                        <p className="text-muted-foreground">{t("cellSelection.selectSuitableGarden")}</p>
                                    </div>
                                )}

                                {selectedGarden && !selectedBed && (
                                    <div className="text-center py-12">
                                        <Grid3X3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                        <h3 className="font-medium text-lg mb-2">{t("cellSelection.selectBed")}</h3>
                                        <p className="text-muted-foreground">{t("cellSelection.selectSuitableBed")}</p>
                                    </div>
                                )}

                                {selectedGarden && selectedBed && (
                                    <div className="space-y-6">
                                        {cellsLoading ? (
                                            <div className="text-center py-3">
                                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-1" />
                                                <p className="text-xs text-muted-foreground">{t("common.loading")}</p>
                                            </div>
                                        ) : availableCellsData?.data?.cells?.length > 0 ? (
                                            <>
                                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h3 className="font-semibold text-blue-900 flex items-center gap-2">
                                                            <Grid3X3 className="h-5 w-5" />
                                                            {selectedBedObj?.name}
                                                        </h3>
                                                        <Badge variant="outline" className="text-blue-700 border-blue-300">
                                                            {selectedBedObj?.column} {t("cellSelection.columns")}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center gap-4 text-sm text-blue-700">
                                                        <span>{availableCellsData.data.cells.filter((c: any) => !c.occupied).length}</span>
                                                        <span>/</span>
                                                        <span>
                                                            {availableCellsData.data.cells.length} {t("cellSelection.emptyCells")}
                                                        </span>
                                                        <span>•</span>
                                                        <span className="font-medium">
                                                            {t("cellSelection.selected")}: {currentSelection?.selected_cells?.length || 0}/
                                                            {currentProduct.quantity}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-5 h-5 border rounded-sm bg-white" aria-hidden="true" />
                                                        <span>{t("cellSelection.legend.available")}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <span className="w-5 h-5 rounded-sm bg-gray-200 border" aria-hidden="true" />
                                                        <span>{t("cellSelection.legend.occupied")}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className="w-5 h-5 rounded-sm bg-green-100 border border-green-500"
                                                            aria-hidden="true"
                                                        />
                                                        <span>{t("cellSelection.legend.selected")}</span>
                                                    </div>
                                                </div>
                                                <div className="flex justify-center items-center mt-6">
                                                    <div className="flex gap-3">
                                                        {selectedBed && hasSelectedCells && !currentProductCompleted && (
                                                            <Button
                                                                onClick={handleAssignCells}
                                                                disabled={assignCellsMutation.isPending}
                                                                variant={hasEnoughCells ? "default" : "secondary"}
                                                            >
                                                                {assignCellsMutation.isPending ? (
                                                                    <>{t("cellSelection.assigningCells")}...</>
                                                                ) : (
                                                                    <>
                                                                        {t("cellSelection.assignCells", {
                                                                            count: currentSelection?.selected_cells?.length,
                                                                        })}
                                                                    </>
                                                                )}
                                                            </Button>
                                                        )}

                                                        {!isStandalone && currentProductCompleted && !isLastProduct && (
                                                            <Button onClick={handleNextProduct}>{t("cellSelection.nextProduct")} →</Button>
                                                        )}

                                                        {!isStandalone && currentProductCompleted && isLastProduct && (
                                                            <Button onClick={() => navigate(`/orders/success/${orderId}`)}>
                                                                {t("cellSelection.completeSelection")}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="overflow-x-auto pb-4 p-1">
                                                    <div
                                                        className="grid gap-3 mx-auto"
                                                        style={{
                                                            gridTemplateColumns: `repeat(${selectedBedObj?.column || 10}, 80px)`,
                                                            width: "fit-content",
                                                        }}
                                                    >
                                                        {availableCellsData.data.cells.map((cell: any, index: number) => {
                                                            const isSelected = currentSelection?.selected_cells.some((c) => c.cell_id === cell.id);
                                                            const isOccupied = cell.occupied;

                                                            const columnCount = selectedBedObj?.column || 10;
                                                            const rowIndex = Math.floor(index / columnCount);
                                                            const colIndex = index % columnCount;
                                                            const columnLetter = String.fromCharCode(65 + colIndex);
                                                            const rowNumber = rowIndex + 1;
                                                            const cellCode = `${columnLetter}${rowNumber}`;

                                                            return (
                                                                <motion.div
                                                                    key={cell.id}
                                                                    whileHover={!isOccupied ? { scale: 1.05 } : {}}
                                                                    whileTap={!isOccupied ? { scale: 0.95 } : {}}
                                                                    className={`
                                                                        w-[80px] h-[80px] border rounded-lg cursor-pointer
                                                                        flex flex-col items-center justify-center
                                                                        text-xs font-medium transition-all duration-200
                                                                        ${
                                                                            isSelected
                                                                                ? "border-green-500 bg-green-50 text-green-800 shadow-md"
                                                                                : isOccupied
                                                                                ? "border-gray-200 bg-gray-200 text-gray-400 cursor-not-allowed"
                                                                                : "border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50/50 hover:shadow-sm"
                                                                        }
                                                                    `}
                                                                    onClick={() =>
                                                                        !isOccupied && handleCellToggle(cell.id, selectedGarden!, selectedBed!)
                                                                    }
                                                                >
                                                                    <span className="font-semibold text-sm mb-1">{cellCode}</span>
                                                                    <span className="text-[11px] text-muted-foreground">
                                                                        {cell.id}
                                                                    </span>
                                                                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5 mt-1 text-green-600" />}
                                                                </motion.div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {currentSelection?.selected_cells?.length < currentProduct.quantity &&
                                                    availableCellsData.data.cells.filter((c: any) => !c.occupied).length === 0 && (
                                                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                                            <div className="flex items-start gap-3">
                                                                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                                    <Grid3X3 className="h-4 w-4 text-amber-600" />
                                                                </div>
                                                                <div>
                                                                    <h4 className="font-medium text-amber-900 mb-1">
                                                                        {t("cellSelection.bedFullTitle")}
                                                                    </h4>
                                                                    <p className="text-sm text-amber-700 mb-3">
                                                                        {t("cellSelection.bedFullDesc", {
                                                                            remaining:
                                                                                currentProduct.quantity -
                                                                                (currentSelection?.selected_cells?.length || 0),
                                                                        })}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                            </>
                                        ) : (
                                            <div className="text-center py-8">
                                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                    <Grid3X3 className="h-8 w-8 text-gray-400" />
                                                </div>
                                                <p className="text-muted-foreground mb-2">{t("cellSelection.noCellsInBed")}</p>
                                                <p className="text-sm text-muted-foreground">{t("cellSelection.selectAnotherBedFromSidebar")}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <AlertCircle className="h-5 w-5 text-amber-500" />
                                {t("cellSelection.confirmTitle")}
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4">
                            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                <p className="text-sm text-amber-800">{t("cellSelection.confirmMessage")}</p>
                            </div>
                            <div className="p-3 bg-muted/50 rounded-lg">
                                <p className="text-sm font-medium mb-1">{t("cellSelection.selectedInfo")}:</p>
                                <p className="text-sm">
                                    <span className="font-medium">{productName(currentProduct?.Product)}</span>
                                </p>
                                <p className="text-sm">
                                    <span className="font-medium">{t("cellSelection.location")}:</span> {selectedGardenObj?.name} →{" "}
                                    {selectedBedObj?.name}
                                </p>
                                <p className="text-sm">
                                    <span className="font-medium">{t("cellSelection.cells")}:</span>{" "}
                                    {currentSelection?.selected_cells?.map((c) => `#${c.cell_id}`).join(", ")}
                                </p>
                            </div>
                            <div className="flex items-center justify-center gap-2 pt-4">
                                <Button onClick={executeAssignment} disabled={assignCellsMutation.isPending}>
                                    {assignCellsMutation.isPending ? (
                                        <>{t("cellSelection.assigningCells")}...</>
                                    ) : (
                                        <>{t("cellSelection.confirmAssign")}</>
                                    )}
                                </Button>
                                <Button variant="outline" onClick={() => setShowConfirmModal(false)}>
                                    {t("common.cancel")}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
};
export default CellSelectionComponent;
