import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { categoryName } from "@/lib/productName";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { apiClient, categoriesApi } from "@/lib/api";
import languages from "@/configs/languages";
import { useAuth } from "@/contexts/AuthContext";
import {
  Gift,
  Network,
  IdCard,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  TreePine,
  User,
  Wallet,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import UserNotificationBell from "../notifications/UserNotificationBell";
import LanguageDropdown from "./LanguageDropdown";
import { Input } from "../ui/input";
import { useSettings } from "@/contexts/SettingsContext";
import { useCart } from "@/hooks/useCart_v1";

export const Header = () => {
  const { t, i18n } = useTranslation();
  const { getSettingValue } = useSettings();

  const { user, logout, isAuthenticated } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isArticlesOpen, setIsArticlesOpen] = useState(false);
  const [search, setSearch] = useState("");
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const cartItemsCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const isDashboardUser =
    user &&
    (user.role === "admin" ||
      user.role === "provider" ||
      user.role === "staff");

  const currentPath = location.pathname;
  const isPlantingPage = currentPath.startsWith("/products");

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => categoriesApi.getCategories({ page: 1, limit: 100000 }),
  });
  const { data: campaignData } = useQuery({
    queryKey: ["campaigns", "first-verified-free-tree", user?.id, "header"],
    queryFn: apiClient.getFirstVerifiedFreeTreeCampaign,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const { data: profileData } = useQuery({
    queryKey: ["profile", "sales-role"],
    queryFn: apiClient.getProfile,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
  const agentRole = profileData?.data?.agent_role;
  const isSalesManager =
    user?.role === "admin" ||
    user?.role === "staff" ||
    agentRole === "dai_ly" ||
    agentRole === "tong_dai_ly";
  const campaign = campaignData?.data;
  const shouldShowCampaignTab =
    campaign?.has_available_rewards === true ||
    Number(campaign?.remaining_count || 0) > 0;
  const campaignPath = campaign?.cta_path || "/campaigns/free-tree";

  return (
    <header className="sticky top-0 z-50 w-full glass-effect border-b border-border/20">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link
            to="/"
            className="flex items-center space-x-2 transition-smooth hover:opacity-80"
          >
            <img
              src={getSettingValue("logo")}
              alt="Logo"
              className="h-12 w-12 max-w-12 full-w-12"
            />
            <span
              className="hidden font-bold text-foreground sm:inline-block"
              dangerouslySetInnerHTML={{ __html: getSettingValue("site_name") }}
            />
          </Link>

          <nav className="hidden md:flex items-center space-x-6">
            <Link
              to="/"
              className={`text-sm transition-smooth ${
                currentPath === "/"
                  ? "font-bold text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("header.home")}
            </Link>
            {shouldShowCampaignTab && (
              <Link
                to={campaignPath}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm transition-smooth ${
                  currentPath.startsWith("/campaigns/free-tree")
                    ? "bg-emerald-700 font-bold text-white"
                    : "bg-emerald-50 font-semibold text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                <Gift className="h-4 w-4" />
                {t("header.promotion")}
              </Link>
            )}
            <Link
              to="/products"
              className={`text-sm transition-smooth ${
                currentPath.startsWith("/products")
                  ? "font-bold text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("header.product")}
            </Link>
            <Link
              to="/ginseng"
              className={`text-sm transition-smooth ${
                currentPath.startsWith("/ginseng")
                  ? "font-bold text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("header.ginseng")}
            </Link>
            <div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`text-sm transition-smooth flex items-center gap-1 ${
                      currentPath.startsWith("/articles")
                        ? "font-bold text-foreground"
                        : "font-normal text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t("header.news")}
                    <ChevronDown
                      className={`h-3 w-3 ${
                        currentPath.startsWith("/articles")
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuItem
                    onClick={() => {
                      navigate("/articles");
                    }}
                  >
                    {t("articles.allCategories")}
                  </DropdownMenuItem>
                  <div className="h-[1px] bg-border/40 my-1" />
                  {categoriesLoading ? (
                    <DropdownMenuItem>{t("common.loading")}</DropdownMenuItem>
                  ) : (
                    categoriesData?.data?.categories?.map((cat: any) => (
                      <DropdownMenuItem
                        key={cat.id}
                        onClick={() => {
                          navigate(`/articles?category=${cat.id}`);
                        }}
                      >
                        {categoryName(cat)}
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
                          <Link
                to="/trading-floor"
                className={`text-sm transition-smooth ${
                  currentPath.startsWith("/trading-floor")
                    ? "font-bold text-foreground"
                    : "font-normal text-muted-foreground hover:text-foreground"
                }`}
              >
                {t("header.trading")}
              </Link>
            <Link
              to="/about"
              className={`text-sm transition-smooth ${
                currentPath.startsWith("/about")
                  ? "font-bold text-foreground"
                  : "font-normal text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("header.introduce")}
            </Link>
          </nav>
          {isPlantingPage && (
            <div className="relative ml-2 w-80 hidden md:block">
              <Input
                type="search"
                placeholder={t("header.search")}
                className="pr-10 w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    navigate(`/products?search=${search}`);
                    setSearch("");
                  }
                }}
              />
              <Button
                variant="ghost"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 rounded-full w-8 h-8 flex items-center justify-center p-0"
                onClick={() => {
                  navigate(`/products?search=${search}`);
                }}
              >
                <Search className="h-5 w-5" />
              </Button>
            </div>
          )}
          <div className="flex items-center space-x-3">
            {isAuthenticated && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/cart")}
                className="relative rounded-full w-12 h-12 flex items-center justify-center p-0 ml-2"
              >
                <ShoppingCart className="h-9 w-9" />
                {cartItemsCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute opacity-1 -right-2 -top-1 h-7 w-7 rounded-full p-0 text-xs flex items-center justify-center"
                  >
                    {cartItemsCount > 100 ? "99+" : cartItemsCount}
                  </Badge>
                )}
              </Button>
            )}

            <LanguageDropdown />

            {isAuthenticated && <UserNotificationBell />}

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 rounded-full"
                  >
                    <Avatar className="h-10 w-10  border-2 border-primary">
                      <AvatarImage
                        src={user?.avatar_url}
                        alt={user?.full_name}
                      />
                      <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                        {user?.full_name?.charAt(0)?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none truncate">
                        {user?.full_name}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground truncate pb-2">
                        {user?.email}
                      </p>
                      <Badge variant="outline" className="w-fit mt-1">
                        {user?.role === "admin"
                          ? t("header.admin")
                          : user?.role === "provider"
                            ? t("header.provider")
                            : t("header.customer")}
                      </Badge>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />

                  {isDashboardUser && (
                    <>
                      <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>{t("header.dashboard")}</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <User className="mr-2 h-4 w-4" />
                    <span>{t("header.profile")}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/orders")}>
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    <span>{t("header.orders")}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/wallet")}>
                    <Wallet className="mr-2 h-4 w-4" />
                    <span>{t("header.wallet")}</span>
                  </DropdownMenuItem>
                  {isSalesManager && (
                    <DropdownMenuItem onClick={() => navigate("/network")}>
                      <Network className="mr-2 h-4 w-4" />
                      <span>{t("header.network")}</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => navigate("/identity-verification")}>
                    <IdCard className="mr-2 h-4 w-4" />
                    <span>{t("header.identity")}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate("/profile?tabs=referral")}
                  >
                    <Gift className="mr-2 h-4 w-4" />
                    <span>{t("header.referral")}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>{t("header.logout")}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/login")}
                >
                  {t("header.login")}
                </Button>
                <Button
                  size="sm"
                  className="bg-gradient-primary hover:shadow-nature-lg"
                  onClick={() => navigate("/register")}
                >
                  {t("header.register")}
                </Button>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border/20 bg-background/95 backdrop-blur">
            {isPlantingPage && (
              <div className="relative ml-2 w-full">
                <Input
                  type="search"
                  placeholder={t("header.search")}
                  className="pr-10 w-full"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      navigate(`/products?search=${search}`);
                      setSearch("");
                    }
                  }}
                />
                <Button
                  variant="ghost"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 rounded-full w-8 h-8 flex items-center justify-center p-0"
                  onClick={() => {
                    navigate(`/products?search=${search}`);
                  }}
                >
                  <Search className="h-5 w-5" />
                </Button>
              </div>
            )}
            <nav className="flex flex-col space-y-3 px-4 py-4">
              <Link
                to="/"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("header.home")}
              </Link>
              {shouldShowCampaignTab && (
                <Link
                  to={campaignPath}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-smooth"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Gift className="h-4 w-4" />
                  {t("header.promotion")}
                </Link>
              )}
              <Link
                to="/products"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("header.product")}
              </Link>
              <Link
                to="/ginseng"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("header.ginseng")}
              </Link>
                              <Link
                  to="/trading-floor"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t("header.trading")}
                </Link>
              <div>
                <button
                  className="w-full flex items-center justify-between text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth px-0 py-2"
                  onClick={() => setIsArticlesOpen((s) => !s)}
                >
                  <span>{t("header.news")}</span>
                  <span className="ml-2">
                    {isArticlesOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {isArticlesOpen && (
                  <div className="pl-4 mt-2 space-y-1">
                    <button
                      className="block w-full text-left text-sm text-muted-foreground hover:text-foreground py-1"
                      onClick={() => {
                        navigate("/articles");
                        setIsMobileMenuOpen(false);
                        setIsArticlesOpen(false);
                      }}
                    >
                      {t("articles.allCategories")}
                    </button>
                    <div className="h-[1px] bg-border/40 my-1" />

                    {categoriesLoading && (
                      <div className="text-sm text-muted-foreground">
                        {t("common.loading")}
                      </div>
                    )}

                    {!categoriesLoading &&
                      categoriesData?.data?.categories?.map((cat: any) => (
                        <button
                          key={cat.id}
                          className="block w-full text-left text-sm text-muted-foreground hover:text-foreground py-1"
                          onClick={() => {
                            navigate(`/articles?category=${cat.id}`);
                            setIsMobileMenuOpen(false);
                            setIsArticlesOpen(false);
                          }}
                        >
                          {categoryName(cat)}
                        </button>
                      ))}
                  </div>
                )}
              </div>
              <Link
                to="/about"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-smooth"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("header.introduce")}
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
