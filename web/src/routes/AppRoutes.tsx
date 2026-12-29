import { DashboardLayout } from "@/components/layout/DashboardLayout";
import Footer from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import ScrollToTop from "@/components/ui/scrolltotop";
import { useAuth } from "@/contexts/AuthContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "../i18n";
import { initFirebaseMessagingFromEnv, requestPermissionAndGetToken } from "../lib/firebase-messaging";

import About from "../app/about/page";
import AIChat from "../app/ai-chat/page";
import ArticleDetails from "../app/articles/[slug]/page";
import Articles from "../app/articles/page";
import Cart from "../app/cart/page";
import Home from "../app/home/page";
import Login from "../app/login/page";
import NotFound from "../app/notFound/page";
import ForgotPassword from "../pages/ForgotPassword";
import FreeTreeCampaign from "../pages/FreeTreeCampaign";
import IdentityVerification from "../pages/IdentityVerification";
import OrderDetails from "../app/order/details/page";
import OrderHistory from "../app/order/page";
import OrderSuccess from "../app/order/success/page";
import PlantDetails from "../app/plants/details/page";
import ProductDetails from "../app/products/[slug]/page";
import ProductGinsengDetails from "../app/products/ginseng/[slug]/page";
import Products from "../app/products/page";
import Profile from "../app/profile/page";
import Register from "../app/register/page";
import ResetPinPage from "../app/reset-pin/page";
import Wallet from "../app/wallet/page";
import TradingFloor from "../app/trading-floor/page";
import ProductsGinseng from "../app/ginseng/page";
import Terms from "../pages/Terms";
import TermDetails from "../pages/TermDetails";
import Network from "../pages/Network";

import ArticlesPage from "../pages/Admin/Articles/Articles";
import BannerPage from "../pages/Admin/Banner/Banner";
import FreeTreeRewardsPage from "../pages/Admin/Campaign/FreeTreeRewards";
import CategoriesPage from "../pages/Admin/Category/Categories";
import RanksPage from "../pages/Admin/Commission/Ranks";
import DashboardOverview from "../pages/Admin/Dashboard/DashboardOverview";
import BedDetail from "../pages/Admin/Garden/BedDetail";
import BedsPage from "../pages/Admin/Garden/Beds";
import GardensPage from "../pages/Admin/Garden/Gardens";
import OrdersPage from "../pages/Admin/Order/Orders";
import GinsengProductPage from "../pages/Admin/Product/GinsengProduct";
import ProductsPage from "../pages/Admin/Product/Products";
import SEOSetting from "../pages/Admin/Setting/SEOSetting";
import ShipPage from "../pages/Admin/Ship/Ship";
import TransactionsPage from "../pages/Admin/Transaction/Transactions";
import SubUsersPage from "../pages/Admin/User/SubUsers";
import UsersPage from "../pages/Admin/User/Users";
import WalletsPage from "../pages/Admin/Wallet/Wallets";
import CommissionHistoryPage from "@/pages/Admin/Commission/CommissionHistory";
import CommissionApprovalPage from "@/pages/Admin/Commission/CommissionApproval";
import QuotaConfigPage from "@/pages/Admin/Commission/QuotaConfig";
import AdminTradingFloor from "../pages/Admin/TradingFloor/TradingFloor";
import ComplaintsPage from "@/pages/Admin/Complaints/Complaints";
import BranchesPage from "@/pages/Admin/Branch/Branches";
import LogBranch from "@/pages/Admin/Branch/LogBranch";
import ProductBranchPage from "@/pages/Admin/Branch/ProductBranch";
import ChatPage from "../pages/Admin/Chat/Chat";
import CommissionPage from "../pages/Admin/Commission/Commission";
import ConditionUpLevel from "../pages/Admin/Commission/ConditionUpLevel";
import RankTreePage from "../pages/Admin/Commission/RankTree";
import NotificationHistoryPage from "../pages/Admin/Notifications/NotificationHistory";
import PaymentMethodsPage from "../pages/Admin/PaymentMethod/PaymentMethod";
import UnmatchedTransactionsPage from "../pages/Admin/Payment/UnmatchedTransactions";
import ProductFeePage from "../pages/Admin/ProductFee/ProductFee";
import ServicePage from "../pages/Admin/Service/Service";
import PushNotificationPage from "../pages/Admin/Setting/PushNotification";
import SettingsPage from "../pages/Admin/Setting/Setting";
import TransferPlantHistoryPage from "../pages/Admin/TransferPlant/TransferPlantHistory";
import AITrainingPage from "../pages/Admin/AITraining/AITraining";
import { useSettings } from "@/contexts/SettingsContext";
import PlantDetailsCode from "@/pages/PlantDetailsCode";
import { MasterWallet } from "@/pages/Admin/Wallet";
import { usePermissions } from "@/hooks/usePermissions";

initFirebaseMessagingFromEnv();
requestPermissionAndGetToken(import.meta.env.VITE_FIREBASE_VAPID_KEY || "", { registerSW: true, swPath: "/firebase-messaging-sw.js" })
    .then((token) => {
        console.log("FCM registration token:", token);
    })
    .catch((error) => {
        console.error("Error getting FCM token:", error);
    });

const ProtectedRoute = ({
    children,
    requiredRoles,
    requiredPermission,
}: {
    children: React.ReactNode;
    requiredRoles?: ("admin" | "provider" | "user" | "staff" | "manager")[];
    requiredPermission?: string;
}) => {
    const { isAuthenticated, user, isLoading } = useAuth();
    const { hasPermission } = usePermissions();
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (requiredRoles && user && !requiredRoles.includes(user.role)) {
        console.log("Access denied - User role:", user.role, "Required roles:", requiredRoles);
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">Truy cập bị từ chối</h1>
                    <p className="text-muted-foreground">Bạn không có quyền truy cập vào trang này.</p>
                    <p className="text-xs text-gray-500 mt-2">Role của bạn: {user.role}</p>
                    <p className="text-xs text-gray-500">Yêu cầu: {requiredRoles.join(", ")}</p>
                </div>
            </div>
        );
    }

    if (requiredPermission && !hasPermission(requiredPermission)) {
        console.log("Access denied - Required permission:", requiredPermission);
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">Truy cập bị từ chối</h1>
                    <p className="text-muted-foreground">Bạn không có quyền xem trang này.</p>
                    <p className="text-xs text-gray-500">Yêu cầu quyền: {requiredPermission}</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
};

const MainLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <ChatProvider enabled>
            <div className="min-h-screen flex flex-col">
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
            </div>
        </ChatProvider>
    );
};

const AppRoutes = () => {
    const { getSettingValue, isLoading: settingsLoading } = useSettings();
    const { isLoading: authLoading } = useAuth();
    const [gateExpired, setGateExpired] = useState(false);
    useEffect(() => {
        const id = setTimeout(() => setGateExpired(true), 3000);
        return () => clearTimeout(id);
    }, []);
    if ((authLoading || settingsLoading) && !gateExpired) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }
    return (
        <BrowserRouter>
            <ScrollToTop />
            <Routes>
                <Route
                    path="/login"
                    element={
                        <MainLayout>
                            <Login />
                        </MainLayout>
                    }
                />

                <Route
                    path="/register"
                    element={
                        <MainLayout>
                            <Register />
                        </MainLayout>
                    }
                />
                <Route
                    path="/terms"
                    element={
                        <MainLayout>
                            <Terms />
                        </MainLayout>
                    }
                />
                <Route
                    path="/terms/:slug"
                    element={
                        <MainLayout>
                            <TermDetails />
                        </MainLayout>
                    }
                />
                <Route
                    path="/forgot-password"
                    element={
                        <MainLayout>
                            <ForgotPassword />
                        </MainLayout>
                    }
                />

                <Route path="/reset-pin" element={<ResetPinPage />} />

                <Route
                    path="/"
                    element={
                        <MainLayout>
                            <Home />
                        </MainLayout>
                    }
                />
                <Route
                    path="/products"
                    element={
                        <MainLayout>
                            <Products />
                        </MainLayout>
                    }
                />
                <Route
                    path="/campaigns/free-tree"
                    element={
                        <MainLayout>
                            <FreeTreeCampaign />
                        </MainLayout>
                    }
                />
                <Route
                    path="/ginseng"
                    element={
                        <MainLayout>
                            <ProductsGinseng />
                        </MainLayout>
                    }
                />
                <Route
                    path="/products/:slug"
                    element={
                        <MainLayout>
                            <ProductDetails />
                        </MainLayout>
                    }
                />
                <Route
                    path="/ginseng/:slug"
                    element={
                        <MainLayout>
                            <ProductGinsengDetails />
                        </MainLayout>
                    }
                />
                <Route
                    path="/ginseng/:branch_id/product/:product_id"
                    element={
                        <MainLayout>
                            <ProductGinsengDetails />
                        </MainLayout>
                    }
                />
                <Route
                    path="/about"
                    element={
                        <MainLayout>
                            <About />
                        </MainLayout>
                    }
                />
                <Route
                    path="/ai-chat"
                    element={
                        <MainLayout>
                            <AIChat />
                        </MainLayout>
                    }
                />
                <Route
                    path="/articles"
                    element={
                        <MainLayout>
                            <Articles />
                        </MainLayout>
                    }
                />
                <Route
                    path="/articles/:slug"
                    element={
                        <MainLayout>
                            <ArticleDetails />
                        </MainLayout>
                    }
                />

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <Profile />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/wallet"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <Wallet />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/network"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <Network />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/identity-verification"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <IdentityVerification />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/trading-floor"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <TradingFloor />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/plants/:slug"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <PlantDetails />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/products/:code/code"
                    element={
                        <MainLayout>
                            <PlantDetailsCode />
                        </MainLayout>
                    }
                />
                <Route
                    path="/cart"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <Cart />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/orders"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <OrderHistory />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/orders/:orderId"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <OrderDetails />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/orders/success/:orderId"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <OrderSuccess />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/orders/:orderId/cells"
                    element={<Navigate to="/orders" replace />}
                />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute requiredRoles={["admin", "provider", "staff", "manager"]}>
                            <DashboardLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route
                        index
                        element={
                            <ProtectedRoute requiredPermission="dashboard.view">
                                <DashboardOverview />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="users" element={<ProtectedRoute requiredPermission="users.view"><UsersPage /></ProtectedRoute>} />
                    <Route path="products" element={<ProtectedRoute requiredPermission="products.view"><ProductsPage /></ProtectedRoute>} />
                    <Route path="my-products" element={<ProtectedRoute requiredRoles={["provider"]} requiredPermission="products.view"><ProductsPage /></ProtectedRoute>} />
                    <Route path="gardens" element={<ProtectedRoute requiredPermission="gardens.view"><GardensPage /></ProtectedRoute>} />
                    <Route path="my-gardens" element={<ProtectedRoute requiredRoles={["provider"]} requiredPermission="gardens.view"><GardensPage /></ProtectedRoute>} />
                    <Route path="branches" element={<ProtectedRoute requiredPermission="branches.view"><BranchesPage /></ProtectedRoute>} />
                    <Route path="orders" element={<ProtectedRoute requiredPermission="orders.view"><OrdersPage /></ProtectedRoute>} />
                    <Route path="categories" element={<ProtectedRoute requiredPermission="categories.view"><CategoriesPage /></ProtectedRoute>} />
                    <Route path="articles" element={<ProtectedRoute requiredPermission="articles.view"><ArticlesPage /></ProtectedRoute>} />
                    <Route
                        path="beds"
                        element={
                            <ProtectedRoute requiredPermission="beds.view">
                                <BedsPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="my-beds" element={<ProtectedRoute requiredRoles={["provider"]} requiredPermission="beds.view"><BedsPage /></ProtectedRoute>} />
                    <Route path="gardens/:gardenId/beds/:bedId" element={<ProtectedRoute requiredPermission="beds.view"><BedDetail /></ProtectedRoute>} />
                    <Route path="wallets" element={<ProtectedRoute requiredPermission="wallets.view"><WalletsPage /></ProtectedRoute>} />
                    <Route path="transactions" element={<ProtectedRoute requiredPermission="transactions.view"><TransactionsPage /></ProtectedRoute>} />
                    <Route path="ranks" element={<ProtectedRoute requiredPermission="ranks.view"><RanksPage /></ProtectedRoute>} />
                    <Route path="banners" element={<ProtectedRoute requiredPermission="banners.view"><BannerPage /></ProtectedRoute>} />
                    <Route path="payment-methods" element={<ProtectedRoute requiredPermission="payment_methods.view"><PaymentMethodsPage /></ProtectedRoute>} />
                    <Route path="unmatched-transactions" element={<ProtectedRoute requiredPermission="payment_methods.view"><UnmatchedTransactionsPage /></ProtectedRoute>} />
                    <Route path="shipping-fees" element={<ProtectedRoute requiredPermission="shipping_fees.view"><ShipPage /></ProtectedRoute>} />
                    <Route path="users-children" element={<ProtectedRoute requiredPermission="users.view"><SubUsersPage /></ProtectedRoute>} />
                    <Route path="ginseng-products" element={<ProtectedRoute requiredPermission="ginseng_products.view"><GinsengProductPage /></ProtectedRoute>} />
                    <Route path="transfer-plant-history" element={<ProtectedRoute requiredPermission="transfer_plant.view"><TransferPlantHistoryPage /></ProtectedRoute>} />
                    <Route path="product-fees" element={<ProtectedRoute requiredPermission="product_fees.view"><ProductFeePage /></ProtectedRoute>} />
                    <Route path="product-services" element={<ProtectedRoute requiredPermission="product_services.view"><ServicePage /></ProtectedRoute>} />
                    <Route path="commissions" element={<ProtectedRoute requiredPermission="commissions.view"><CommissionPage /></ProtectedRoute>} />
                    <Route path="rank-conditions" element={<ProtectedRoute requiredPermission="ranks.view"><ConditionUpLevel /></ProtectedRoute>} />
                    <Route path="settings" element={<ProtectedRoute requiredRoles={["admin"]} requiredPermission="settings.view"><SettingsPage /></ProtectedRoute>} />
                    <Route path="chat" element={<ProtectedRoute requiredPermission="chat.view"><ChatPage /></ProtectedRoute>} />
                    <Route path="SEO-setting" element={<ProtectedRoute requiredPermission="seo.manage"><SEOSetting /></ProtectedRoute>} />
                    <Route path="rank-tree" element={<ProtectedRoute requiredPermission="ranks.view"><RankTreePage /></ProtectedRoute>} />
                    <Route path="push-notifications" element={<ProtectedRoute requiredPermission="notifications.manage"><PushNotificationPage /></ProtectedRoute>} />
                    <Route path="notifications" element={<ProtectedRoute requiredPermission="notifications.manage"><NotificationHistoryPage /></ProtectedRoute>} />
                    <Route path="commission-history" element={<ProtectedRoute requiredPermission="commissions.view"><CommissionHistoryPage /></ProtectedRoute>} />
                    <Route path="commission-approval" element={<ProtectedRoute requiredRoles={["admin", "staff"]}><CommissionApprovalPage /></ProtectedRoute>} />
                    <Route path="quota-config" element={<ProtectedRoute requiredRoles={["admin", "staff"]}><QuotaConfigPage /></ProtectedRoute>} />
                    <Route path="trading-floor" element={<ProtectedRoute requiredPermission="trading.view"><AdminTradingFloor /></ProtectedRoute>} />
                    <Route path="complaints" element={<ProtectedRoute requiredPermission="complaints.view"><ComplaintsPage /></ProtectedRoute>} />
                    <Route path="campaigns/free-tree-rewards" element={<ProtectedRoute requiredRoles={["admin"]}><FreeTreeRewardsPage /></ProtectedRoute>} />
                    <Route path="branches/logs" element={<ProtectedRoute requiredPermission="branches.view"><LogBranch /></ProtectedRoute>} />
                    <Route path="branches/products" element={<ProtectedRoute requiredPermission="branches.view"><ProductBranchPage /></ProtectedRoute>} />
                    <Route path="master-wallet" element={<ProtectedRoute requiredPermission="master_wallet.view"><MasterWallet /></ProtectedRoute>} />
                    <Route path="ai-training" element={<ProtectedRoute requiredRoles={["admin"]}><AITrainingPage /></ProtectedRoute>} />
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
};

export default AppRoutes;
