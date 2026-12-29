import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { settingsApi } from "@/lib/api";
import { usePermissions } from "@/hooks/usePermissions";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarHeader,
    useSidebar,
} from "@/components/ui/sidebar";
import {
    LayoutDashboard,
    TreePine,
    Users,
    Package,
    ShoppingCart,
    MapPin,
    FileText,
    Settings,
    BarChart3,
    Wallet,
    Crown,
    Grid3X3,
    FolderOpen,
    ArrowUpDown,
    DollarSign,
    ChevronDown,
    ChevronRight,
    MessageSquare,
    Globe,
    Building,
    Brain,
    Gift,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { sub } from "date-fns";

const adminMenuItems = [
    {
        title: "Tổng quan",
        i18nKey: "sidebar.overview",
        url: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard.view",
    },
    {
        title: "Quản lý người dùng",
        i18nKey: "sidebar.user_management",
        icon: Users,
        url: "/dashboard/users",
        permission: "users.view",
    },
    {
        title: "Quản lý sản phẩm",
        i18nKey: "sidebar.product_management",
        icon: Package,
        submenu: [
            {
                title: "Quản lý sản phẩm tại vườn",
                i18nKey: "sidebar.products",
                url: "/dashboard/products",
                icon: Package,
                permission: "products.view",
            },
            {
                title: "Quản lý sản phẩm đã chế biến",
                i18nKey: "sidebar.ginseng_products",
                url: "/dashboard/ginseng-products",
                icon: Package,
                permission: "ginseng_products.view",
            },
        ],
    },
    {
        title: "Quản lý vườn",
        i18nKey: "sidebar.garden_management",
        icon: MapPin,
        submenu: [
            {
                title: "Quản lý vườn",
                i18nKey: "sidebar.gardens",
                url: "/dashboard/gardens",
                icon: MapPin,
                permission: "gardens.view",
            },
            {
                title: "Quản lý luống",
                i18nKey: "sidebar.beds",
                url: "/dashboard/beds",
                icon: Grid3X3,
                permission: "beds.view",
            },
        ],
    },
    {
        title: "Quản lý đơn hàng",
        i18nKey: "sidebar.orders",
        url: "/dashboard/orders",
        icon: ShoppingCart,
        permission: "orders.view",
    },
    {
        title: "Quản lý ví",
        i18nKey: "sidebar.walletsManagement",
        icon: Wallet,
        submenu: [
            {
                title: "Quản lý ví",
                i18nKey: "sidebar.wallets",
                url: "/dashboard/wallets",
                icon: Wallet,
                permission: "wallets.view",
            },
            {
                title: "Quản lý ví tổng",
                i18nKey: "sidebar.master_wallet",
                url: "/dashboard/master-wallet",
                icon: Wallet,
                permission: "master_wallet.view",
            },
            {
                title: "Quản lý phương thức thanh toán",
                i18nKey: "sidebar.payment_methods",
                url: "/dashboard/payment-methods",
                icon: Wallet,
                permission: "payment_methods.view",
            },
            {
                title: "Tiền về chưa khớp",
                url: "/dashboard/unmatched-transactions",
                icon: Wallet,
                permission: "payment_methods.view",
            },
        ],
    },
    {
        title: "Quản lý phí",
        i18nKey: "sidebar.fee_management",
        icon: DollarSign,
        submenu: [
            {
                title: "Quản lý phí vận chuyển",
                i18nKey: "sidebar.shipping_fees",
                url: "/dashboard/shipping-fees",
                icon: ShoppingCart,
                permission: "shipping_fees.view",
            },
            {
                title: "Quản lý phí sản phẩm",
                i18nKey: "sidebar.product_fees",
                url: "/dashboard/product-fees",
                icon: DollarSign,
                permission: "product_fees.view",
            },
        ],
    },
    {
        title: "Quản lý dịch vụ",
        i18nKey: "sidebar.product_services",
        url: "/dashboard/product-services",
        icon: Package,
        permission: "product_services.view",
    },
    {
        title: "Quản lý giao dịch",
        i18nKey: "sidebar.transaction_management",
        icon: ArrowUpDown,
        submenu: [
            {
                title: "Quản lý giao dịch",
                i18nKey: "sidebar.transactions",
                url: "/dashboard/transactions",
                icon: ArrowUpDown,
                permission: "transactions.view",
            },
            {
                title: "Lịch sử chuyển cây",
                i18nKey: "sidebar.transfer_plant_history",
                url: "/dashboard/transfer-plant-history",
                icon: ArrowUpDown,
                permission: "transfer_plant.view",
            },
        ],
    },
    {
        title: "Quản lý mức hoa hồng",
        i18nKey: "sidebar.commissions",
        icon: Crown,
        submenu: [
            {
                title: "Quản lý mức hoa hồng",
                i18nKey: "sidebar.commissions",
                url: "/dashboard/commissions",
                icon: Crown,
                permission: "commissions.view",
            },
            {
                title: "Lịch sử hoa hồng",
                i18nKey: "sidebar.commission_history",
                url: "/dashboard/commission-history",
                icon: Crown,
                permission: "commissions.view",
            },
            {
                title: "Duyệt & chi hoa hồng",
                i18nKey: "sidebar.commission_approval",
                url: "/dashboard/commission-approval",
                icon: Crown,
                permission: "commissions.view",
            },
            {
                title: "Cấu hình chỉ tiêu",
                i18nKey: "sidebar.quota_config",
                url: "/dashboard/quota-config",
                icon: Crown,
                permission: "commissions.view",
            },
        ],
    },
    {
        title: "Quản lý thành viên",
        i18nKey: "sidebar.member_management",
        icon: Crown,
        submenu: [
            {
                title: "Hạng thành viên",
                i18nKey: "sidebar.ranks",
                url: "/dashboard/ranks",
                icon: Crown,
                permission: "ranks.view",
            },
            {
                title: "Điều kiện thăng hạng",
                i18nKey: "sidebar.rank_conditions",
                url: "/dashboard/rank-conditions",
                icon: Crown,
                permission: "ranks.view",
            },
            {
                title: "Cấu trúc phân cấp",
                i18nKey: "sidebar.rank_tree",
                url: "/dashboard/rank-tree",
                icon: Crown,
                permission: "ranks.view",
            },
        ],
    },
    {
        title: "Quản lý nội dung",
        i18nKey: "sidebar.content_management",
        icon: FileText,
        submenu: [
            {
                title: "Quản lý bài viết",
                i18nKey: "sidebar.articles",
                url: "/dashboard/articles",
                icon: FileText,
                permission: "articles.view",
            },
            {
                title: "Quản lý danh mục",
                i18nKey: "sidebar.categories",
                url: "/dashboard/categories",
                icon: FolderOpen,
                permission: "categories.view",
            },
        ],
    },
    {
        title: "Quản lý Mua bán cây",
        i18nKey: "sidebar.trading_floor",
        url: "/dashboard/trading-floor",
        icon: ShoppingCart,
        permission: "trading.view",
    },
    {
        title: "Campaign tặng cây",
        url: "/dashboard/campaigns/free-tree-rewards",
        icon: Gift,
    },
    {
        title: "Chat với khách hàng",
        i18nKey: "sidebar.chat",
        url: "/dashboard/chat",
        icon: MessageSquare,
        permission: "chat.view",
    },
    {
        title: "Quản lý banner",
        i18nKey: "sidebar.banners",
        url: "/dashboard/banners",
        icon: BarChart3,
        permission: "banners.view",
    },
    {
        title: "Khiếu nại",
        i18nKey: "sidebar.complaints",
        url: "/dashboard/complaints",
        icon: MessageSquare,
        permission: "complaints.view",
    },
    {
        title: "Cài đặt",
        i18nKey: "sidebar.settings",
        icon: Settings,
        submenu: [
            {
                title: "Cài đặt hệ thống",
                i18nKey: "sidebar.settingsystem",
                url: "/dashboard/settings",
                icon: Settings,
                permission: "settings.view",
            },
            {
                title: "Cài đặt SEO",
                i18nKey: "sidebar.seo",
                url: "/dashboard/SEO-setting",
                icon: Globe,
                permission: "seo.manage",
            },
            {
                title: "Cài đặt thông báo đẩy",
                i18nKey: "sidebar.push_notifications",
                url: "/dashboard/push-notifications",
                icon: Globe,
                permission: "notifications.manage",
            },
            {
                title: "Huấn luyện AI",
                i18nKey: "sidebar.ai_training",
                url: "/dashboard/ai-training",
                icon: Brain,
                permission: "settings.view",
            },
        ],
    },
];

const providerMenuItems = [
    {
        title: "Tổng quan",
        i18nKey: "sidebar.overview",
        url: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard.view",
    },
    {
        title: "Sản phẩm của tôi",
        i18nKey: "sidebar.my_products",
        url: "/dashboard/my-products",
        icon: Package,
        permission: "products.view",
    },
    {
        title: "Vườn của tôi",
        i18nKey: "sidebar.my_gardens",
        url: "/dashboard/my-gardens",
        icon: MapPin,
        permission: "gardens.view",
    },
    {
        title: "Luống của tôi",
        i18nKey: "sidebar.my_beds",
        url: "/dashboard/my-beds",
        icon: Grid3X3,
        permission: "beds.view",
    },
    {
        title: "Đơn hàng",
        i18nKey: "sidebar.orders",
        url: "/dashboard/orders",
        icon: ShoppingCart,
        permission: "orders.view",
    },
    {
        title: "Mua bán cây",
        i18nKey: "sidebar.trading_floor",
        url: "/dashboard/trading-floor",
        icon: MessageSquare,
        permission: "trading.view",
    },
    {
        title: "Chat với khách hàng",
        i18nKey: "sidebar.chat",
        url: "/dashboard/chat",
        icon: MessageSquare,
        permission: "chat.view",
    },
];

const staffMenuItems = [
    {
        title: "Quản lý luống",
        i18nKey: "sidebar.beds",
        url: "/dashboard/beds",
        icon: Grid3X3,
        permission: "beds.view",
    },
];

const managerMenuItems = [
    {
        title: "Tổng quan",
        i18nKey: "sidebar.overview",
        url: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard.view",
    },
    {
        title: "Quản lý chi nhánh",
        i18nKey: "sidebar.branches",
        icon: Building,
        submenu: [
            {
                title: "Danh sách chi nhánh",
                i18nKey: "sidebar.branches",
                url: "/dashboard/branches",
                icon: Building,
                permission: "branches.view",
            },
            {
                title: "Nhật ký chi nhánh",
                i18nKey: "sidebar.branch_logs",
                url: "/dashboard/branches/logs",
                icon: Building,
                permission: "branches.view",
            },
            {
                title: "Sản phẩm theo chi nhánh",
                i18nKey: "sidebar.branch_products",
                url: "/dashboard/branches/products",
                icon: Package,
                permission: "branches.view",
            },
        ],
    },
    {
        title: "Quản lý đơn hàng",
        i18nKey: "sidebar.orders",
        url: "/dashboard/orders",
        icon: ShoppingCart,
        permission: "orders.view",
    },
];


export const DashboardSidebar = () => {
    const { user } = useAuth();
    const location = useLocation();
    const { state } = useSidebar();
    const { t } = useTranslation();
    const [expandedMenus, setExpandedMenus] = useState<string[]>([]);

    const { hasPermission } = usePermissions();

    const baseMenuItems = user?.role === "admin"
        ? adminMenuItems
        : user?.role === "staff"
            ? staffMenuItems
            : (user?.role as string) === "manager"
                ? managerMenuItems
                : providerMenuItems;

    const menuItems = baseMenuItems
        .map((item) => {
            if (item.submenu) {
                const filteredSubmenu = item.submenu.filter((sub) => {
                    return !sub.permission || hasPermission(sub.permission);
                });
                if (filteredSubmenu.length === 0) return null;
                return { ...item, submenu: filteredSubmenu };
            }
            if (item.permission && !hasPermission(item.permission)) {
                return null;
            }
            return item;
        })
        .filter(Boolean) as any[];

    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const mountedRef = useRef(true);
    useEffect(() => {
        return () => { mountedRef.current = false; };
    }, []);
    useEffect(() => {
        settingsApi
            .getSettings()
            .then((res: any) => {
                if (!mountedRef.current) return;
                let url = null;
                if (Array.isArray(res?.data)) {
                    const logoObj = res.data.find((item: any) => item.key === "logo");
                    if (logoObj && logoObj.value) {
                        url = logoObj.value.replace(/^"|"$/g, "");
                    }
                }
                setLogoUrl(url);
            })
            .catch(() => {
                if (mountedRef.current) setLogoUrl(null);
            });
    }, []);

    const isActive = (path: string) => {
        if (path === "/dashboard") {
            return location.pathname === "/dashboard";
        }
        if (location.pathname === path) return true;
        return location.pathname.startsWith(path + "/");
    };

    const isSubmenuActive = (submenu: any[]) => {
        return submenu.some((item) => isActive(item.url));
    };

    const toggleSubmenu = (menuTitle: string) => {
        setExpandedMenus((prev) => (prev.includes(menuTitle) ? prev.filter((item) => item !== menuTitle) : [...prev, menuTitle]));
    };

    const isCollapsed = state === "collapsed";

    return (
        <Sidebar className={isCollapsed ? "w-16" : "w-64"}>
            <SidebarHeader className="border-b border-sidebar-border">
                <Link to="/" className="flex items-center space-x-2 px-4 py-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary overflow-hidden">
                        {logoUrl ? (
                            <img src={logoUrl} alt="Logo" className="h-8 w-8 object-contain" />
                        ) : (
                            <TreePine className="h-5 w-5 text-sidebar-primary-foreground" />
                        )}
                    </div>
                    {!isCollapsed && <span className="font-bold text-sidebar-foreground">iWE FARM</span>}
                </Link>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>
                        {user?.role === "admin"
                            ? t("sidebar.admin")
                            : user?.role === "staff"
                                ? "Nhân viên"
                                : (user?.role as string) === "manager"
                                    ? "Tổng đại lý"
                                    : t("sidebar.provider")}
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {menuItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    {item.submenu ? (
                                        <>
                                            <SidebarMenuButton
                                                onClick={() => toggleSubmenu(item.title)}
                                                isActive={isSubmenuActive(item.submenu)}
                                                className="transition-smooth"
                                            >
                                                <div className="flex items-center space-x-3 w-full">
                                                    <item.icon className="h-4 w-4" />
                                                    {!isCollapsed && (
                                                        <>
                                                            <span className="flex-1">{t(item.i18nKey || item.title)}</span>
                                                            {expandedMenus.includes(item.title) ? (
                                                                <ChevronDown className="h-4 w-4" />
                                                            ) : (
                                                                <ChevronRight className="h-4 w-4" />
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </SidebarMenuButton>
                                            {!isCollapsed && expandedMenus.includes(item.title) && (
                                                <div className="ml-6 mt-1 space-y-1">
                                                    {item.submenu.map((subItem) => (
                                                        <SidebarMenuButton
                                                            key={subItem.title}
                                                            asChild
                                                            isActive={isActive(subItem.url)}
                                                            className="transition-smooth text-sm"
                                                        >
                                                            <Link to={subItem.url} className="flex items-center space-x-3">
                                                                <subItem.icon className="h-3 w-3" />
                                                                <span>{t(subItem.i18nKey || subItem.title)}</span>
                                                            </Link>
                                                        </SidebarMenuButton>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <SidebarMenuButton asChild isActive={isActive(item.url)} className="transition-smooth">
                                            <Link to={item.url} className="flex items-center space-x-3">
                                                <item.icon className="h-4 w-4" />
                                                {!isCollapsed && <span>{t(item.i18nKey || item.title)}</span>}
                                            </Link>
                                        </SidebarMenuButton>
                                    )}
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
};
