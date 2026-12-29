import QrCard from "@/components/qr/QrCard";
import { PlantCareHistoryList } from "@/components/plants/PlantCareHistoryList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { productsApi } from "@/lib/api";
import purify from "../lib/sanitize";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, Grid3X3, Hash, Leaf, ListChecks, MapPin, Shield, TreePine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

const PlantDetails = () => {
    const { t } = useTranslation();
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();

    const {
        data: plant,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["my-plant", slug],
        queryFn: () => productsApi.getMyPlantsDetails(slug),
        enabled: !!slug && isAuthenticated,
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-subtle">
                <div className="container mx-auto px-4 py-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <Skeleton className="h-8 w-32" />
                            <Skeleton className="aspect-square w-full rounded-lg" />
                        </div>
                        <div className="space-y-6">
                            <Skeleton className="h-8 w-3/4" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-32 w-full" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !plant) {
        return (
            <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
                <Card className="w-full max-w-md">
                    <CardContent className="text-center py-8">
                        <TreePine className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-xl font-semibold mb-2">{t("plantDetails.notFound.title", "Không tìm thấy cây")}</h3>
                        <p className="text-muted-foreground mb-4">
                            {t("plantDetails.notFound.description", "Cây bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.")}
                        </p>
                        <Button onClick={() => navigate("/wallet")}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            {t("plantDetails.notFound.backButton", "Quay lại ví")}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="mb-6">
                    <Button variant="ghost" onClick={() => navigate("/wallet")} className="mb-4">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        {t("plantDetails.backToWallet", "Quay lại ví")}
                    </Button>
                </motion.div>

                <div className="grid lg:grid-cols-2 gap-8">
                    <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
                        <Card className="overflow-hidden">
                            <div className="aspect-square relative">
                                {plant.images?.[0] ? (
                                    <img
                                        src={plant.images[0]}
                                        alt={plant.name}
                                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-muted">
                                        <Leaf className="h-24 w-24 text-muted-foreground" />
                                    </div>
                                )}
                            </div>
                        </Card>

                        <Card className="mt-6">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <Leaf className="h-5 w-5 text-green-600" />
                                    {t("plantDetails.descriptionTitle", "Mô tả về cây")}
                                </CardTitle>
                            </CardHeader>
                            <CardDescription className="text-lg p-4">
                                <span dangerouslySetInnerHTML={{ __html: purify(plant.description) }} />
                            </CardDescription>
                        </Card>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="space-y-6">
                        <div>
                            <h1 className="text-3xl font-bold flex items-center gap-3 mb-2">
                                <TreePine className="h-8 w-8 text-green-600" />
                                {plant.name}
                            </h1>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <Leaf className="h-5 w-5 text-green-600" />
                                    {t("plantDetails.basicInfo")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.name", "Tên cây")}</span>
                                        <span className="text-sm font-medium">{plant.name}</span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.age", "Tuổi")}</span>
                                        <span className="text-sm font-medium">
                                            {plant.age || 1} {t("plantDetails.years", "năm tuổi")}
                                        </span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.estimatedValue", "Giá trị")}</span>
                                        <span className="text-sm font-bold text-green-600">{formatPrice(plant.price_with_services ?? plant.display_price ?? plant.price)}</span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.stock", "Số lượng")}</span>
                                        <span className="text-sm font-medium">{plant.stock}</span>
                                    </div>

                                    <div className="flex justify-between py-2">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.statusLabel", "Trạng thái")}</span>
                                        <span className="text-sm font-medium text-green-600">
                                            {plant.status || (plant.is_active ? t("plantDetails.status.active") : t("plantDetails.status.inactive"))}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <Hash className="h-5 w-5 text-blue-600" />
                                    {t("plantDetails.detailedInfo")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.code", "Mã cây")}</span>
                                        <span className="text-sm font-medium">{plant?.code || "#" + plant?.id}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.slug", "Slug")}</span>
                                        <span className="text-sm font-medium">{plant.slug}</span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.plantingDate", "Ngày trồng")}</span>
                                        <span className="text-sm font-medium">{plant.birth_date ? formatDate(plant.birth_date) : "-"}</span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.createdAt", "Ngày tạo")}</span>
                                        <span className="text-sm font-medium">{formatDate(plant.created_at)}</span>
                                    </div>

                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-sm text-muted-foreground">{t("plantDetails.updatedAt", "Ngày cập nhật")}</span>
                                        <span className="text-sm font-medium">{formatDate(plant.updated_at)}</span>
                                    </div>

                                    <div className="pt-4">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <Camera className="h-4 w-4 text-indigo-600" />
                                                <span className="text-sm font-medium">{t("plantDetails.labels.camera", "Camera")}</span>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    plant.camera_url
                                                        ? window.open(plant.camera_url, "_blank")
                                                        : toast.error(t("plantDetails.noCameraUrl", "No camera URL available"))
                                                }
                                                disabled={!plant.camera_url}
                                            >
                                                {t("plantDetails.viewCamera", "View camera")}
                                            </Button>
                                        </div>

                                        {plant.camera_username && (
                                            <div className="flex justify-between py-2 border-b">
                                                <span className="text-sm text-muted-foreground">
                                                    {t("plantDetails.cameraUsername", "Username Camera")}
                                                </span>
                                                <span className="text-sm font-mono bg-slate-100 px-2 py-1 rounded">{plant.camera_username}</span>
                                            </div>
                                        )}

                                        {plant.camera_password && (
                                            <div className="flex justify-between py-2">
                                                <span className="text-sm text-muted-foreground">
                                                    {t("plantDetails.cameraPassword", "Password Camera")}
                                                </span>
                                                <span className="text-sm font-mono bg-slate-100 px-2 py-1 rounded">{plant.camera_password}</span>
                                            </div>
                                        )}

                                        {!plant.camera_url && !plant.camera_username && !plant.camera_password && (
                                            <p className="text-xs text-muted-foreground italic">
                                                {t("plantDetails.noCameraInfo", "Chưa có thông tin camera")}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <QrCard qr={plant.product_detail_qr} name={plant.name} slug={plant.slug} />
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <MapPin className="h-5 w-5 text-green-600" />
                                    {t("plantDetails.growingLocation", "Vị trí trồng")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {!plant.cell_id ? (
                                    <div className="text-center py-8">
                                        <Grid3X3 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                                        <p className="text-sm text-muted-foreground mb-4">
                                            {t("wallet.myPlantsList.notAssigned", "Chưa có thông tin")}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="flex justify-between py-2 border-b">
                                            <span className="text-sm text-muted-foreground">{t("plantDetails.labels.garden", "Vườn")}</span>
                                            <span className="text-sm font-medium">{plant.garden_name || "-"}</span>
                                        </div>

                                        <div className="flex justify-between py-2 border-b">
                                            <span className="text-sm text-muted-foreground">{t("plantDetails.labels.bed", "Luống")}</span>
                                            <span className="text-sm font-medium">{plant.bed_name || "-"}</span>
                                        </div>

                                        <div className="flex justify-between py-2">
                                            <span className="text-sm text-muted-foreground">{t("plantDetails.labels.cell", "Ô")}</span>
                                            <span className="text-sm font-medium">{plant.cell_number || "-"}</span>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {plant.product_services && plant.product_services.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <Leaf className="h-5 w-5 text-green-600" />
                                        {t("plantDetails.activeServices")}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2">
                                        {plant.product_services.map((service: any, index: number) => (
                                            <div key={service.id} className="p-3 border rounded-lg">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <Shield className="h-5 w-5 text-green-600 mt-1" />
                                                        <div>
                                                            <div className="text-sm font-medium">
                                                                {service.service_type === "care"
                                                                    ? t("plantDetails.serviceType.care")
                                                                    : service.service_type === "insurance"
                                                                    ? t("plantDetails.serviceType.insurance")
                                                                    : service.service_type}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground mt-1">
                                                                <div>
                                                                    <span className="font-medium mr-1">{t("plantDetails.serviceLabel.start")}</span>
                                                                    {service.start_date ? formatDate(service.start_date) : "-"}
                                                                </div>
                                                                <div>
                                                                    <span className="font-medium mr-1">{t("plantDetails.serviceLabel.end")}</span>
                                                                    {service.end_date ? formatDate(service.end_date) : "-"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0">
                                                        <Badge variant={service.status === "active" ? "default" : "secondary"}>
                                                            {service.status === "active"
                                                                ? t("plantDetails.serviceStatus.active")
                                                                : service.status === "inactive"
                                                                ? t("plantDetails.serviceStatus.inactive")
                                                                : service.status}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {plant.care_histories && plant.care_histories.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <ListChecks className="h-5 w-5 text-green-600" />
                                        Lịch sử chăm sóc
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <PlantCareHistoryList histories={plant.care_histories} />
                                </CardContent>
                            </Card>
                        )}

                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default PlantDetails;
