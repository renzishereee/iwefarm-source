import { useState } from "react";
import { TrendingUp, TrendingDown, History, CreditCard, HelpCircle } from "lucide-react";
import TradingGuide from "@/components/trading/TradingGuide";
import { useTranslation } from "react-i18next";
import VerifyIdentity from "@/components/trading/VerifyIdentity";
import MarketOrders from "@/components/trading/MarketOrders";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import CreateSellOrder from "@/components/trading/CreateSellOrder";
import CreateBuyRequest from "@/components/trading/CreateBuyRequest";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BankingManagement from "@/components/wallet/BankingManagement";
import MySellingOrders from "@/components/trading/MySellingOrders";
import MyPurchaseHistory from "@/components/trading/MyPurchaseHistory";
import MyComplaintsPanel from "@/components/trading/MyComplaintsPanel";
import BuyRequestMatches from "@/components/trading/BuyRequestMatches";

const TradingFloor = () => {
    const { t } = useTranslation();
    const [isVerified, setIsVerified] = useState(false);
    const [activeView, setActiveView] = useState<"buy" | "sell">("sell");
    const [showBankingDialog, setShowBankingDialog] = useState(false);
    const [showMyOrdersDialog, setShowMyOrdersDialog] = useState(false);

    return (
        <div className="min-h-screen bg-background">
            <div className="border-b bg-gradient-to-r from-emerald-50 via-white to-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="h-6 w-6 text-green-600" />
                                <h1 className="text-xl font-bold">{t("wallet.trading.title")}</h1>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2">
                                        <HelpCircle className="h-4 w-4" />
                                        {t("wallet.trading.guide.title")}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>{t("wallet.trading.guide.title")}</DialogTitle>
                                    </DialogHeader>
                                    <TradingGuide />
                                </DialogContent>
                            </Dialog>

                            <Dialog open={showBankingDialog} onOpenChange={setShowBankingDialog}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2">
                                        <CreditCard className="h-4 w-4" />
                                        {t("wallet.bankingManagement")}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>{t("wallet.bankingManagement")}</DialogTitle>
                                    </DialogHeader>
                                    <BankingManagement />
                                </DialogContent>
                            </Dialog>

                            <Dialog open={showMyOrdersDialog} onOpenChange={setShowMyOrdersDialog}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2">
                                        <History className="h-4 w-4" />
                                        {t("wallet.trading.myOrders.title")}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>{t("wallet.trading.myOrders.title")}</DialogTitle>
                                    </DialogHeader>
                                    <Tabs defaultValue="selling" className="w-full">
                                        <TabsList className="grid w-full grid-cols-4">
                                            <TabsTrigger value="selling">{t("wallet.trading.myOrders.sellingHistory")}</TabsTrigger>
                                            <TabsTrigger value="purchase">{t("wallet.trading.myOrders.purchaseHistory")}</TabsTrigger>
                                            <TabsTrigger value="matches">{t("wallet.trading.matches.tabLabel")}</TabsTrigger>
                                            <TabsTrigger value="complaints">{t("trading.complain.tab")}</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="selling" className="mt-4">
                                            <MySellingOrders />
                                        </TabsContent>
                                        <TabsContent value="purchase" className="mt-4">
                                            <MyPurchaseHistory />
                                        </TabsContent>
                                        <TabsContent value="matches" className="mt-4">
                                            <BuyRequestMatches />
                                        </TabsContent>
                                        <TabsContent value="complaints" className="mt-4">
                                            <MyComplaintsPanel />
                                        </TabsContent>
                                    </Tabs>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-4">
                <VerifyIdentity onVerified={() => setIsVerified(true)} />
            </div>

            <div className="container mx-auto px-4 pb-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-8 space-y-4">
                        <Card className="p-4 bg-white/80 shadow-sm ring-1 ring-border/10">
                            <MarketOrders />
                        </Card>
                    </div>

                    <div className="lg:col-span-4 space-y-4">
                        <Card className="p-4 bg-white/90 shadow-sm ring-1 ring-border/10">
                            <div className="grid grid-cols-2 gap-2 mb-4">
                                <Button
                                    variant={activeView === "buy" ? "default" : "outline"}
                                    className={activeView === "buy" ? "bg-green-600 hover:bg-green-700" : ""}
                                    onClick={() => setActiveView("buy")}
                                >
                                    <TrendingUp className="h-4 w-4 mr-2" />
                                    {t("wallet.trading.action.buy")}
                                </Button>
                                <Button
                                    variant={activeView === "sell" ? "default" : "outline"}
                                    className={activeView === "sell" ? "bg-red-600 hover:bg-red-700" : ""}
                                    onClick={() => setActiveView("sell")}
                                >
                                    <TrendingDown className="h-4 w-4 mr-2" />
                                    {t("wallet.trading.action.sell")}
                                </Button>
                            </div>

                            {activeView === "sell" ? <CreateSellOrder /> : <CreateBuyRequest />}
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TradingFloor;
