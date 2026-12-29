import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { productsApi, walletApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";

const AssetsSummary = () => {
    const { isAuthenticated, user } = useAuth();
    const { t } = useTranslation();

    const { data: balanceData } = useQuery({
        queryKey: ["wallet-balance", user?.id],
        queryFn: async () => {
            const response = await walletApi.getBalance();
            return response.data;
        },
        enabled: isAuthenticated,
    });

    const { data: myPlantsData } = useQuery({
        queryKey: ["my-plants", user?.id],
        queryFn: () => productsApi.getMyPlantsList({ page: 1, limit: 1000000 }),
        enabled: isAuthenticated,
    });

    const treeValue = Number(myPlantsData?.data?.total_price_with_services ?? myPlantsData?.data?.total_price ?? 0);

    return (
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        {t("wallet.assetsSummary.title")}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("wallet.assetsSummary.balance")}:</span>
                        <span className="font-semibold">{formatPrice(balanceData?.balance || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("wallet.assetsSummary.treeValue")}:</span>
                        <span className="font-semibold">{formatPrice(treeValue)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg">
                        <span className="font-medium">{t("wallet.assetsSummary.total")}:</span>
                        <span className="font-bold text-green-600">
                            {formatPrice(Number(balanceData?.balance || 0) + treeValue)}
                        </span>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default AssetsSummary;
