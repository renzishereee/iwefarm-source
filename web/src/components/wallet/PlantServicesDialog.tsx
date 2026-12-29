import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { productServicesApi } from "@/lib/api";
import { ProductService } from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { enUS, vi } from "date-fns/locale";
import { Settings } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ServiceCard } from "./ServiceCard";

interface PlantServicesDialogProps {
    plantId: number;
    plantName: string;
    trigger?: React.ReactNode;
}

export const PlantServicesDialog = ({ plantId, plantName, trigger }: PlantServicesDialogProps) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);

    const { data: servicesData, isLoading } = useQuery({
        queryKey: ["plant-services", plantId],
        queryFn: () => productServicesApi.getProductServices(plantId),
        enabled: isOpen && !!plantId,
    });

    const services = servicesData?.data.services || [];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4 mr-2" />
                        {t("wallet.services.dialog.viewServices")}
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" />
                        {t("wallet.services.dialog.title", { plantName })}
                    </DialogTitle>
                    <DialogDescription>{t("wallet.services.dialog.description")}</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {isLoading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
                            <p>{t("common.loading")}</p>
                        </div>
                    ) : services.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {services.map((service: ProductService) => (
                                <ServiceCard key={service.id} service={service} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-semibold mb-2">{t("wallet.services.dialog.noServices")}</h3>
                            <p className="text-muted-foreground">{t("wallet.services.dialog.noServicesDesc")}</p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};
