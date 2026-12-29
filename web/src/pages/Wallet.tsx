import { Button } from "@/components/ui/button";
import AssetsSummary from "@/components/wallet/AssetsSummary";
import BalanceCard from "@/components/wallet/BalanceCard";
import MyPlantsList from "@/components/wallet/MyPlantsList";
import RecentTransactions from "@/components/wallet/RecentTransactions";
import { CreditCard, Wallet as WalletIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const Wallet = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <WalletIcon className="h-8 w-8" />
                        {t("wallet.title")}
                    </h1>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-6 lg:sticky top-20 self-start">
                        <BalanceCard />
                        <RecentTransactions />
                    </div>
                    <div className="lg:col-span-2">
                        <MyPlantsList />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Wallet;
