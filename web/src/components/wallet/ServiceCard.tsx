import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPrice } from "@/utils/utils";
import { Calendar, Clock, History, Leaf, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useState } from "react";
import { ProductService, ProductServiceHistory } from "@/types/api";
import { format, differenceInDays, parseISO, addYears } from "date-fns";
import { vi, enUS } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productServicesApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ExtendServiceDialog } from "./ExtendServiceDialog";

interface ServiceCardProps {
    service: ProductService;
}

export const ServiceCard = ({ service }: ServiceCardProps) => {
    const { t, i18n } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [isExtendDialogOpen, setIsExtendDialogOpen] = useState(false);
    const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);

    const locale = i18n.language === "vi" ? vi : enUS;

    const endDate = parseISO(service.end_date);
    const daysLeft = differenceInDays(endDate, new Date());
    const status = service.status;
    const isExpired = status === "expired";
    const isExtended = status === "extended";
    const isActive = status === "active";
    const isPending = status === "pending";
    const isExpiring = daysLeft <= 30 && daysLeft >= 0 && isActive;

    const { data: historyData, isLoading: isLoadingHistory } = useQuery({
        queryKey: ["service-history", service.id],
        queryFn: () => productServicesApi.getServiceHistory(service.id),
        enabled: isHistoryDialogOpen,
    });

    const getStatusBadge = () => {
        if (isExpired) {
            return <Badge variant="destructive">{t("wallet.services.status.expired")}</Badge>;
        }
        if (isExtended) {
            return <Badge className="bg-blue-100 text-blue-800 border-blue-300">{t("wallet.services.status.extended")}</Badge>;
        }
        if (isPending) {
            return <Badge className="bg-gray-100 text-gray-800 border-gray-300">{t("wallet.services.status.pending")}</Badge>;
        }
        if (isExpiring) {
            return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">{t("wallet.services.status.expiring")}</Badge>;
        }
        if (isActive) {
            return <Badge className="bg-green-500">{t("wallet.services.status.active")}</Badge>;
        }
        return null;
    };

    const getServiceTypeDisplay = () => {
        return t(`wallet.services.serviceType.${service.service_type}`);
    };

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Card className={`hover:shadow-lg transition-shadow ${isExpired ? "border-red-200" : isExpiring ? "border-yellow-300" : ""}`}>
                <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <Leaf className="h-5 w-5 text-green-600" />
                                {getServiceTypeDisplay()}
                            </CardTitle>
                            {service.Product && (
                                <CardDescription className="mt-1">
                                    {t("wallet.services.card.plantName", { name: service.Product.name })}
                                </CardDescription>
                            )}
                        </div>
                        {getStatusBadge()}
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{t("wallet.services.card.expiresOn")}</span>
                        </div>
                        <span className="font-medium">{format(endDate, "dd/MM/yyyy", { locale })}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>{isExpired ? t("wallet.services.card.expired") : t("wallet.services.card.daysLeft", { days: daysLeft })}</span>
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                        <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="flex-1">
                                    <History className="h-4 w-4 mr-2" />
                                    {t("wallet.services.card.viewHistory")}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                    <DialogTitle>{t("wallet.services.history.title")}</DialogTitle>
                                </DialogHeader>
                                <div className="max-h-96 overflow-y-auto">
                                    {isLoadingHistory ? (
                                        <div className="text-center py-4">
                                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" />
                                        </div>
                                    ) : historyData?.data && historyData.data.length > 0 ? (
                                        <div className="space-y-3">
                                            {historyData.data.map((item: any) => (
                                                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                                                    <div>
                                                        <p className="font-medium">
                                                            {item.action === "extend" && item.years_added
                                                                ? t("wallet.services.history.extended", { years: item.years_added })
                                                                : t(`wallet.services.history.${item.action}`)}
                                                        </p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {format(parseISO(item.created_at), "dd/MM/yyyy HH:mm", { locale })}
                                                        </p>
                                                        {item.previous_end_date && item.new_end_date && (
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                {t("wallet.services.history.period")}:{" "}
                                                                {format(parseISO(item.previous_end_date), "dd/MM/yyyy", { locale })} →{" "}
                                                                {format(parseISO(item.new_end_date), "dd/MM/yyyy", { locale })}
                                                            </p>
                                                        )}
                                                        {item.notes && <p className="text-xs text-gray-500 mt-1">{item.notes}</p>}
                                                    </div>
                                                    {item.amount_paid && <span className="text-sm font-medium">{formatPrice(item.amount_paid)}</span>}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-muted-foreground">{t("wallet.services.history.noHistory")}</div>
                                    )}
                                </div>
                            </DialogContent>
                        </Dialog>

                        <Button
                            size="sm"
                            className="flex-1"
                            onClick={() => {
                                setIsExtendDialogOpen(true);
                            }}
                        >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            {t("wallet.services.extendButton")}
                        </Button>
                    </div>

                    <ExtendServiceDialog
                        isOpen={isExtendDialogOpen}
                        onClose={() => setIsExtendDialogOpen(false)}
                        service={{
                            id: service.id,
                            product_id: service.product_id,
                            service_type: service.service_type,
                            product_name: service.Product?.name || "",
                            expires_at: service.end_date,
                        }}
                        onSuccess={() => {
                            queryClient.invalidateQueries({ queryKey: ["user-services"] });
                            toast({
                                title: t("wallet.services.extend.success.title"),
                                description: t("wallet.services.extend.success.description"),
                            });
                        }}
                    />
                </CardContent>
            </Card>
        </motion.div>
    );
};
