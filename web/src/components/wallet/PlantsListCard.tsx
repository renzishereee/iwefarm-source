import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { productsApi } from "@/lib/api";
import { formatDate, formatDateTime, formatPrice } from "@/utils/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Calendar, Leaf, MapPin, Settings, ChevronDown, ChevronUp, Clock, RefreshCw, Plus, Scissors, ListChecks } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PlantServicesDialog } from "./PlantServicesDialog";
import { ExtendServiceDialog } from "./ExtendServiceDialog";
import { PlantCareHistoryList } from "@/components/plants/PlantCareHistoryList";
import { useState } from "react";
import { format, differenceInDays, parseISO } from "date-fns";
import { vi, enUS } from "date-fns/locale";

const PlantsListCard = ({ selectedPlants, tree, handleSelectPlant }) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [isServicesExpanded, setIsServicesExpanded] = useState(false);
    const [isCareExpanded, setIsCareExpanded] = useState(false);
    const [extendDialogOpen, setExtendDialogOpen] = useState(false);
    const [selectedService, setSelectedService] = useState(null);
    const [harvestDialogOpen, setHarvestDialogOpen] = useState(false);
    const [harvestForm, setHarvestForm] = useState({
        customer_name: "",
        customer_phone: "",
        customer_email: "",
        shipping_address: "",
        shipping_fee: "0",
        note: "",
    });

    const locale = i18n.language === "vi" ? vi : enUS;

    const services = tree.product_services || [];
    const careHistories = Array.isArray(tree.care_histories) ? tree.care_histories : [];
    const hasActiveServices = services.some(
        (service) => service.status === "active" || service.status === "expired" || service.status === "extended"
    );
    const activeServicesCount = services.filter(
        (service) => service.status === "active" || service.status === "expired" || service.status === "extended"
    ).length;

    const hasExpiredSoon = services.some((service) => {
        if (service.status === "expired") return true;
        if (service.status !== "active") return false;
        const now = new Date();
        const endDate = parseISO(service.end_date);
        const daysUntilExpiry = differenceInDays(endDate, now);
        return daysUntilExpiry <= 7 && daysUntilExpiry >= 0;
    });

    const getExpiryStatus = () => {
        const expiredServices = services.filter((s) => s.status === "expired").length;
        const expiringSoonServices = services.filter((service) => {
            if (service.status !== "active") return false;
            const now = new Date();
            const endDate = parseISO(service.end_date);
            const daysUntilExpiry = differenceInDays(endDate, now);
            return daysUntilExpiry <= 7 && daysUntilExpiry >= 0;
        }).length;

        if (expiredServices > 0) {
            return { type: "expired", count: expiredServices };
        }
        if (expiringSoonServices > 0) {
            return { type: "expiring", count: expiringSoonServices };
        }
        return null;
    };

    const expiryStatus = getExpiryStatus();
    const displayPrice = Number(tree.price_with_services ?? tree.display_price ?? tree.price ?? 0);
    const basePrice = Number(tree.base_price ?? tree.price ?? 0);
    const serviceFeeTotal = Number(tree.service_fee_total ?? 0);
    const canHarvest = Number(tree.age || 0) >= 4 && tree.status !== "harvested" && !tree.is_locked;

    const harvestMutation = useMutation({
        mutationFn: async () => productsApi.harvestMyPlant(tree.id, {
            customer_name: harvestForm.customer_name.trim(),
            customer_phone: harvestForm.customer_phone.trim(),
            customer_email: harvestForm.customer_email.trim() || undefined,
            shipping_address: harvestForm.shipping_address.trim(),
            shipping_fee: Number(harvestForm.shipping_fee) || 0,
            note: harvestForm.note.trim() || undefined,
        }),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ["my-plants"] });
            queryClient.invalidateQueries({ queryKey: ["my-plants-age-list"] });
            toast({ title: res?.message || "Tạo yêu cầu thu hoạch thành công" });
            setHarvestDialogOpen(false);
            setHarvestForm({ customer_name: "", customer_phone: "", customer_email: "", shipping_address: "", shipping_fee: "0", note: "" });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message || "Không thể tạo yêu cầu thu hoạch";
            toast({ title: "Lỗi", description: msg, variant: "destructive" });
        },
    });

    const updateHarvestField = (field: string, value: string) => {
        setHarvestForm((prev) => ({ ...prev, [field]: value }));
    };

    const submitHarvest = () => {
        if (!harvestForm.customer_name.trim() || !harvestForm.customer_phone.trim() || !harvestForm.shipping_address.trim()) {
            toast({ title: "Thiếu thông tin", description: "Vui lòng nhập họ tên, số điện thoại và địa chỉ nhận cây", variant: "destructive" });
            return;
        }
        harvestMutation.mutate();
    };

    const getServiceStatusBadge = (service) => {
        const now = new Date();
        const endDate = parseISO(service.end_date);
        const daysUntilExpiry = differenceInDays(endDate, now);

        switch (service.status) {
            case "active":
                if (daysUntilExpiry <= 7 && daysUntilExpiry >= 0) {
                    return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">{t("wallet.services.status.expiring")}</Badge>;
                }
                return <Badge className="bg-green-500 text-white">{t("wallet.services.status.active")}</Badge>;
            case "extended":
                return <Badge className="bg-blue-500 text-white">{t("wallet.services.status.extended")}</Badge>;
            case "expired":
                return <Badge className="bg-red-100 text-red-800 border-red-300">{t("wallet.services.status.expired")}</Badge>;
            case "pending":
                return <Badge className="bg-blue-500 text-white">{t("wallet.services.status.pending")}</Badge>;
            default:
                return <Badge variant="outline">{t("common.unknown")}</Badge>;
        }
    };

    return (
        <>
            <motion.div
                key={tree.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className={`border rounded-lg p-3 md:p-4 hover:shadow-lg transition-shadow space-y-3 md:space-y-4 ${
                    selectedPlants.includes(tree.id) ? "ring-2 ring-green-500" : ""
                } ${hasExpiredSoon ? "ring-2 ring-yellow-400 bg-yellow-50/30" : ""}`}
            >
                <div className="block md:hidden space-y-3">
                    <div className="flex items-start gap-3">
                        <Checkbox
                            checked={selectedPlants.includes(tree.id)}
                            onCheckedChange={(checked) => handleSelectPlant(tree.id, !!checked)}
                            className="mt-1"
                        />
                        <div className="w-16 h-16 bg-gradient-secondary rounded-lg flex items-center justify-center flex-shrink-0">
                            {tree.images ? (
                                <img src={tree.images[0]} alt={tree.name} className="w-full h-full object-cover border rounded-lg" />
                            ) : (
                                <Leaf className="h-6 w-6 text-green-600" />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm leading-tight line-clamp-2">{tree.name}</h4>
                                    <h6 className="font-thin text-xs">({formatDateTime(tree.created_at)})</h6>

                                    {expiryStatus && (
                                        <Badge
                                            className={`text-xs mt-1 ${
                                                expiryStatus.type === "expired"
                                                    ? "bg-red-100 text-red-800 border-red-300"
                                                    : "bg-yellow-100 text-yellow-800 border-yellow-300"
                                            }`}
                                        >
                                            {expiryStatus.type === "expired"
                                                ? t("wallet.services.card.expiredServices", { count: expiryStatus.count })
                                                : t("wallet.services.card.expiringSoonServices", { count: expiryStatus.count })}
                                        </Badge>
                                    )}
                                </div>
                                <div className="text-right ml-2">
                                    <p className="text-sm font-bold text-green-600">{formatPrice(displayPrice)}</p>
                                    <p className="text-xs text-muted-foreground">{t("wallet.myPlantsList.estimatedValue")}</p>
                                    {serviceFeeTotal > 0 && <p className="text-[11px] text-muted-foreground">Gốc {formatPrice(basePrice)}</p>}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                            <span>{t("wallet.myPlantsList.age", { age: tree.age })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            {tree.cell_id ? (
                                <>
                                </>
                            ) : (
                                <Badge variant="outline" className="text-xs text-orange-600">
                                    {t("wallet.myPlantsList.notAssigned")}
                                </Badge>
                            )}
                        </div>
                    </div>

                    {hasActiveServices && (
                        <div className="flex items-center gap-2 text-xs">
                            <Settings className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                            <Badge className="text-xs bg-green-500">{t("wallet.services.card.servicesCount", { count: activeServicesCount })}</Badge>
                            <Button variant="ghost" size="sm" className="h-5 p-1 ml-auto" onClick={() => setIsServicesExpanded(!isServicesExpanded)}>
                                {isServicesExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </Button>
                        </div>
                    )}

                    {careHistories.length > 0 && (
                        <div className="flex items-center gap-2 text-xs">
                            <ListChecks className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                            <Badge variant="secondary" className="text-xs">{careHistories.length} lịch sử chăm sóc</Badge>
                            <Button variant="ghost" size="sm" className="h-5 p-1 ml-auto" onClick={() => setIsCareExpanded(!isCareExpanded)}>
                                {isCareExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </Button>
                        </div>
                    )}

                    <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    if ("slug" in tree && tree.slug) {
                                        navigate(`/plants/${tree.slug}`);
                                    }
                                }}
                                className="flex-1 text-xs h-8"
                            >
                                {t("wallet.myPlantsList.viewDetail")}
                            </Button>
                            {hasActiveServices && (
                                <PlantServicesDialog
                                    plantId={tree.id}
                                    plantName={tree.name}
                                    trigger={
                                        <Button variant="outline" size="sm" className="flex-1 text-xs h-8">
                                            <Settings className="h-3 w-3 mr-1" />
                                            {t("wallet.services.card.manageServices")}
                                        </Button>
                                    }
                                />
                            )}
                            {canHarvest && (
                                <Button variant="outline" size="sm" className="flex-1 text-xs h-8" onClick={() => setHarvestDialogOpen(true)}>
                                    <Scissors className="h-3 w-3 mr-1" />
                                    Thu hoạch
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="hidden md:flex items-start gap-4">
                    <div className="flex items-center">
                        <Checkbox
                            disabled={tree.is_locked}
                            checked={selectedPlants.includes(tree.id)}
                            onCheckedChange={(checked) => handleSelectPlant(tree.id, !!checked)}
                        />
                        <div className="w-20 h-20 bg-gradient-secondary rounded-lg flex items-center justify-center ml-2 flex-shrink-0">
                            {tree.images ? (
                                <img src={tree.images[0]} alt={tree.name} className="w-full h-full object-cover border rounded-lg" />
                            ) : (
                                <Leaf className="h-8 w-8 text-green-600" />
                            )}
                        </div>
                    </div>
                    <div className="flex-1">
                        <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-md line-clamp-2 break-words">{tree.name}</h4>
                                <h6 className="font-thin text-xs text-muted-foreground">({formatDateTime(tree.created_at)})</h6>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <p className="text-lg font-bold text-green-600">{formatPrice(displayPrice)}</p>
                                <p className="text-xs text-muted-foreground">{t("wallet.myPlantsList.estimatedValue")}</p>
                                {serviceFeeTotal > 0 && <p className="text-xs text-muted-foreground">Giá gốc {formatPrice(basePrice)}</p>}
                            </div>
                        </div>
                        {expiryStatus && (
                            <div className="mb-3">
                                <Badge
                                    className={`text-xs ${
                                        expiryStatus.type === "expired"
                                            ? "bg-red-100 text-red-800 border-red-300"
                                            : "bg-yellow-100 text-yellow-800 border-yellow-300"
                                    }`}
                                >
                                    {expiryStatus.type === "expired"
                                        ? t("wallet.services.card.expiredServices", { count: expiryStatus.count })
                                        : t("wallet.services.card.expiringSoonServices", { count: expiryStatus.count })}
                                </Badge>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{t("wallet.myPlantsList.age", { age: tree.age })}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {!tree.cell_id && (
                                    <>
                                        <MapPin className="h-4 w-4 text-muted-foreground" />
                                        <Badge variant="outline" className="text-xs text-orange-600">
                                            {t("wallet.myPlantsList.notAssigned")}
                                        </Badge>
                                    </>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {hasActiveServices && (
                                    <>
                                        <Settings className="h-4 w-4 text-muted-foreground" />
                                        <div className="flex items-center gap-2">
                                            <Badge className="text-xs bg-green-500">
                                                {t("wallet.services.card.servicesCount", { count: activeServicesCount })}
                                            </Badge>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 p-1"
                                                onClick={() => setIsServicesExpanded(!isServicesExpanded)}
                                            >
                                                {isServicesExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {careHistories.length > 0 && (
                                    <>
                                        <ListChecks className="h-4 w-4 text-muted-foreground" />
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary" className="text-xs">{careHistories.length} lịch sử chăm sóc</Badge>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 p-1"
                                                onClick={() => setIsCareExpanded(!isCareExpanded)}
                                            >
                                                {isCareExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        if ("slug" in tree && tree.slug) {
                                            navigate(`/plants/${tree.slug}`);
                                        }
                                    }}
                                >
                                    {t("wallet.myPlantsList.viewDetail")}
                                </Button>
                            </div>
                            <div className="flex gap-2">
                                {hasActiveServices && (
                                    <PlantServicesDialog
                                        plantId={tree.id}
                                        plantName={tree.name}
                                        trigger={
                                            <Button variant="outline" size="sm">
                                                <Settings className="h-4 w-4 mr-1" />
                                                {t("wallet.services.card.manageServices")}
                                            </Button>
                                        }
                                    />
                                )}
                                {canHarvest && (
                                    <Button variant="outline" size="sm" onClick={() => setHarvestDialogOpen(true)}>
                                        <Scissors className="h-4 w-4 mr-1" />
                                        Thu hoạch
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {hasActiveServices && (
                    <Collapsible open={isServicesExpanded} onOpenChange={setIsServicesExpanded}>
                        <CollapsibleContent className="mt-4">
                            <div className="border-t pt-4">
                                <div className="flex items-center justify-between mb-3">
                                    <h5 className="font-medium text-sm">{t("wallet.services.card.activeServices")}</h5>
                                    <span className="text-xs text-muted-foreground">
                                        {t("wallet.services.card.servicesTotal", { count: services.length })}
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {services.map((service, index) => (
                                        <div key={`${tree.id}-service-${index}`} className="p-3 border rounded-lg bg-muted/50">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="font-medium text-sm capitalize">{service.service_type}</div>
                                                {getServiceStatusBadge(service)}
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    {t("wallet.services.card.startDate")}{" "}
                                                    {format(parseISO(service.start_date), "dd/MM/yyyy", { locale })}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {t("wallet.services.card.endDate")} {format(parseISO(service.end_date), "dd/MM/yyyy", { locale })}
                                                </div>
                                            </div>
                                            {(service.status === "active" || service.status === "extended") && (
                                                <div className="mt-2 flex gap-1 justify-end">
                                                    <PlantServicesDialog
                                                        plantId={tree.id}
                                                        plantName={tree.name}
                                                        trigger={
                                                            <Button variant="ghost" size="sm" className="h-6 text-xs">
                                                                {t("wallet.services.card.details")}
                                                            </Button>
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
                )}

                {careHistories.length > 0 && (
                    <Collapsible open={isCareExpanded} onOpenChange={setIsCareExpanded}>
                        <CollapsibleContent className="mt-4">
                            <div className="border-t pt-4">
                                <div className="flex items-center justify-between mb-3">
                                    <h5 className="font-medium text-sm">Lịch sử chăm sóc</h5>
                                    <span className="text-xs text-muted-foreground">{careHistories.length} cập nhật</span>
                                </div>
                                <PlantCareHistoryList histories={careHistories} compact={false} limit={5} />
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
                )}
            </motion.div>
            {selectedService && (
                <ExtendServiceDialog
                    isOpen={extendDialogOpen}
                    onClose={() => {
                        setExtendDialogOpen(false);
                        setSelectedService(null);
                    }}
                    service={{
                        id: selectedService.id,
                        service_type: selectedService.service_type,
                        product_name: tree.name,
                        expires_at: selectedService.end_date,
                    }}
                    onSuccess={() => {
                        setExtendDialogOpen(false);
                        setSelectedService(null);
                    }}
                />
            )}
            <Dialog open={harvestDialogOpen} onOpenChange={setHarvestDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Yêu cầu thu hoạch cây</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <Input placeholder="Họ tên người nhận" value={harvestForm.customer_name} onChange={(e) => updateHarvestField("customer_name", e.target.value)} />
                            <Input placeholder="Số điện thoại" value={harvestForm.customer_phone} onChange={(e) => updateHarvestField("customer_phone", e.target.value)} />
                        </div>
                        <Input placeholder="Email (nếu có)" value={harvestForm.customer_email} onChange={(e) => updateHarvestField("customer_email", e.target.value)} />
                        <Textarea placeholder="Địa chỉ nhận cây thật" value={harvestForm.shipping_address} onChange={(e) => updateHarvestField("shipping_address", e.target.value)} />
                        <Input inputMode="numeric" placeholder="Phí giao/đóng gói nếu có" value={harvestForm.shipping_fee} onChange={(e) => updateHarvestField("shipping_fee", e.target.value.replace(/[^0-9]/g, ""))} />
                        <Textarea placeholder="Ghi chú" value={harvestForm.note} onChange={(e) => updateHarvestField("note", e.target.value)} />
                        <div className="rounded-md bg-muted/40 p-3 text-sm text-muted-foreground">
                            Cây sẽ chuyển sang trạng thái đã thu hoạch và bị khóa giao dịch sau khi tạo yêu cầu.
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setHarvestDialogOpen(false)}>Hủy</Button>
                            <Button onClick={submitHarvest} disabled={harvestMutation.isPending}>{harvestMutation.isPending ? "Đang tạo..." : "Xác nhận"}</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default PlantsListCard;
