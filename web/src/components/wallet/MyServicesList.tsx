import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Settings, Leaf, Plus, Filter } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { productServicesApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { ServiceCard } from "./ServiceCard";
import { ProductService } from "@/types/api";

export const MyServicesList = () => {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [serviceTypeFilter, setServiceTypeFilter] = useState<string>("all");
    const [activeTab, setActiveTab] = useState("active");

    const {
        data: servicesData,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["user-services", statusFilter, serviceTypeFilter],
        queryFn: () =>
            productServicesApi.getUserServices({
                page: 1,
                limit: 1000,
                status: statusFilter === "all" ? undefined : statusFilter,
                service_type: serviceTypeFilter === "all" ? undefined : serviceTypeFilter,
            }),
        enabled: isAuthenticated,
    });

    const services = servicesData?.data?.services || [];

    const filteredServices = services.filter((service: ProductService) => {
        if (activeTab === "active") {
            return service.status === "active";
        } else if (activeTab === "expired") {
            return service.status === "expired";
        }
        return true;
    });

    const activeServices = services.filter((s: ProductService) => s.status === "active");
    const expiredServices = services.filter((s: ProductService) => s.status === "expired");

    const renderServicesList = (servicesList: ProductService[]) => {
        if (servicesList.length === 0) {
            return (
                <div className="text-center py-12">
                    <Settings className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">{t("wallet.services.noServices")}</h3>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">{t("wallet.services.noServicesDesc")}</p>
                    <Button onClick={() => navigate("/products")}>
                        <Plus className="h-4 w-4 mr-2" />
                        Mua cây trồng
                    </Button>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {servicesList.map((service: ProductService) => (
                    <ServiceCard key={service.id} service={service} />
                ))}
            </div>
        );
    };

    if (isLoading) {
        return (
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
                <Card>
                    <CardContent className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
                        <p>{t("common.loading")}</p>
                    </CardContent>
                </Card>
            </motion.div>
        );
    }

    if (error) {
        return (
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
                <Card>
                    <CardContent className="text-center py-8">
                        <p className="text-destructive">{t("common.errorMessage")}</p>
                    </CardContent>
                </Card>
            </motion.div>
        );
    }

    return (
        <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Leaf className="h-5 w-5" />
                                {t("wallet.services.title")}
                            </CardTitle>
                            <CardDescription className="mt-1">{t("wallet.services.description")}</CardDescription>
                        </div>
                        <Button variant="outline" onClick={() => navigate("/products")}>
                            <Plus className="h-4 w-4 mr-2" />
                            Mua thêm cây
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                            <TabsList className="grid w-full sm:w-auto grid-cols-2">
                                <TabsTrigger value="active" className="flex items-center gap-2">
                                    <Leaf className="h-4 w-4" />
                                    Đang hoạt động ({activeServices.length})
                                </TabsTrigger>
                                <TabsTrigger value="expired" className="flex items-center gap-2">
                                    <Settings className="h-4 w-4" />
                                    Đã hết hạn ({expiredServices.length})
                                </TabsTrigger>
                            </TabsList>

                            <div className="flex flex-col sm:flex-row gap-2">
                                <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
                                    <SelectTrigger className="w-full sm:w-40">
                                        <SelectValue placeholder="Loại dịch vụ" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả</SelectItem>
                                        <SelectItem value="care">{t("wallet.services.serviceType.care")}</SelectItem>
                                        <SelectItem value="maintenance">{t("wallet.services.serviceType.maintenance")}</SelectItem>
                                        <SelectItem value="monitoring">{t("wallet.services.serviceType.monitoring")}</SelectItem>
                                        <SelectItem value="nutrition">{t("wallet.services.serviceType.nutrition")}</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-full sm:w-32">
                                        <SelectValue placeholder="Trạng thái" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả</SelectItem>
                                        <SelectItem value="active">{t("wallet.services.status.active")}</SelectItem>
                                        <SelectItem value="expired">{t("wallet.services.status.expired")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <TabsContent value="active" className="mt-6">
                            {renderServicesList(activeServices)}
                        </TabsContent>

                        <TabsContent value="expired" className="mt-6">
                            {renderServicesList(expiredServices)}
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </motion.div>
    );
};
