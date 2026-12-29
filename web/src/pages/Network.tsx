import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Network as NetworkIcon, LayoutDashboard, Coins, TrendingUp, Store, Target } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DashboardTab from "./network/DashboardTab";
import TreeView from "./network/TreeView";
import CommissionTab from "./network/CommissionTab";
import SalesTab from "./network/SalesTab";
import CustomersTab from "./network/CustomersTab";
import ProgressTab from "./network/ProgressTab";

export default function Network() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { data: profileData, isLoading } = useQuery({
        queryKey: ["profile", "sales-role"],
        queryFn: apiClient.getProfile,
        staleTime: 5 * 60 * 1000,
    });
    const role = profileData?.data?.agent_role;
    const isAdmin = user?.role === "admin" || user?.role === "staff";
    if (isLoading) return <div className="container mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground">Đang tải…</div>;
    if (!isAdmin && role !== "dai_ly" && role !== "tong_dai_ly") return <Navigate to="/" replace />;
    return (
        <div className="container mx-auto max-w-6xl px-4 py-6">
            <div className="mb-4">
                <h1 className="text-2xl font-bold">{t("network.title")}</h1>
                <p className="text-sm text-muted-foreground">{t("network.subtitle")}</p>
            </div>

            <Tabs defaultValue="overview" className="w-full">
                <TabsList className="mb-4 flex w-full flex-wrap justify-start gap-1 h-auto">
                    <TabsTrigger value="overview" className="gap-1.5">
                        <LayoutDashboard className="h-4 w-4" /> {t("network.tabOverview")}
                    </TabsTrigger>
                    <TabsTrigger value="tree" className="gap-1.5">
                        <NetworkIcon className="h-4 w-4" /> {t("network.tabTree")}
                    </TabsTrigger>
                    <TabsTrigger value="commission" className="gap-1.5">
                        <Coins className="h-4 w-4" /> {t("network.tabCommission")}
                    </TabsTrigger>
                    <TabsTrigger value="sales" className="gap-1.5">
                        <TrendingUp className="h-4 w-4" /> {t("network.tabSales")}
                    </TabsTrigger>
                    <TabsTrigger value="customers" className="gap-1.5">
                        <Store className="h-4 w-4" /> {t("network.tabCustomers")}
                    </TabsTrigger>
                    <TabsTrigger value="progress" className="gap-1.5">
                        <Target className="h-4 w-4" /> {t("network.tabProgress")}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview"><DashboardTab /></TabsContent>
                <TabsContent value="tree"><TreeView /></TabsContent>
                <TabsContent value="commission"><CommissionTab /></TabsContent>
                <TabsContent value="sales"><SalesTab /></TabsContent>
                <TabsContent value="customers"><CustomersTab /></TabsContent>
                <TabsContent value="progress"><ProgressTab /></TabsContent>
            </Tabs>
        </div>
    );
}
